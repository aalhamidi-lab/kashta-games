import { drawFresh, pickOne } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { isExcused, withoutAbsent } from "#game/excused.ts";
import { heldIn, pay, queueFor, returnTurn, spendTurn } from "#game/lap.ts";
import { partsAs, withFewest, withPart } from "#game/parts.ts";
import type { Said, Taboo } from "#game/party-types.ts";
import { atTable, personAt, phonesHere, withoutEmptySeats } from "#game/people.ts";
import { DESCRIBE_SECONDS, DESCRIBED_POINTS, FEWEST_AT_PARTY, LATE_BAN_MS, SETTLE_MS } from "#game/rules.ts";
import { tapTime } from "#game/tap-time.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";

const onStage = (game: Game, stage: Taboo, change: Partial<Taboo>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

// why: a judge reads the card on a phone, and a host whose phone shows it to somebody else has seen it anyway.
const judgeFor = (game: Game, speaker: string, context: Context) => {
  const others = atTable(game).filter(({ id }) => id !== speaker);
  const phones = new Set(phonesHere(game, context).map(({ id }) => id));
  const withPhones = others.filter(({ id }) => phones.has(id));
  const hosts = withPhones.filter(({ device }) => device !== null && game.hosts.includes(device));
  const wanted = phones.has(speaker) ? withPhones : hosts;
  return pickOne(withFewest(wanted.length > 0 ? wanted : others, partsAs("judge")), context.random)?.id;
};

interface Next {
  id: string;
  no: number;
  queue: string[];
  gains: Taboo["gains"];
}

const over = (game: Game, stage: Taboo): Game => onStage(game, stage, { step: "over", card: null, endsAt: null });

const readyFor = (game: Game, { id, no, queue, gains }: Next, context: Context): Game | null => {
  const [speaker, ...rest] = queue.filter(person => personAt(game, person) !== undefined);
  const judge = speaker === undefined ? undefined : judgeFor(game, speaker, context);
  if (speaker === undefined || judge === undefined) return null;
  const stage: Taboo = {
    kind: "taboo",
    id,
    step: "ready",
    no,
    total: no + rest.length,
    queue: rest,
    speaker,
    judge,
    card: null,
    cardAt: 0,
    holder: null,
    endsAt: null,
    said: [],
    gains,
  };
  return { ...game, stage };
};

export const startTaboo = (game: Game, context: Context): Outcome => {
  const table = withoutAbsent(withoutEmptySeats(game), "taboo", context);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  if (context.bank.taboos.length === 0) return "nothingLeft";
  // why: whoever missed their turn when a round was stopped has it in the next one.
  const next = {
    id: context.newId(),
    no: 1,
    queue: queueFor(table, "describe", context.random),
    gains: heldIn(table, "describe"),
  };
  return readyFor(table, next, context) ?? "needsThreePlayers";
};

const goOn = (game: Game, stage: Taboo, context: Context): Game =>
  readyFor(game, { ...stage, no: stage.no + 1 }, context) ?? over(game, stage);

const withNewCard = (game: Game, stage: Taboo, { bank, random, now }: Context): Game => {
  const drawn = drawFresh({ items: bank.taboos, used: game.used.taboos, level: game.settings.level, random });
  if (drawn === null) return onStage(game, stage, { card: null });
  return onStage({ ...game, used: { ...game.used, taboos: drawn.used } }, stage, { card: drawn.item, cardAt: now });
};

export const describe = (game: Game, stage: Taboo, holder: string | null, context: Context): Outcome => {
  if (stage.step !== "ready") return "movedOn";
  const counted = withPart(spendTurn(game, "describe", stage.speaker), stage.judge, "judge");
  const endsAt = context.now + DESCRIBE_SECONDS * 1000;
  return withNewCard(notePlayed(counted, "taboo", context), { ...stage, step: "talking", holder, endsAt }, context);
};

// why: the phone of whoever describes may die, and then they go on with a host's.
export const takeCard = (game: Game, stage: Taboo, device: string): Outcome =>
  stage.step === "talking" ? onStage(game, stage, { holder: device }) : "movedOn";

interface Tap {
  card: string;
  at: number;
}

const isInTime = ({ step, endsAt }: Taboo, at: number, { now }: Context) =>
  step === "talking" && endsAt !== null && tapTime(at, now) <= endsAt;

// what: the word that is out now is done with, and the next one comes.
export const closeWord = (
  game: Game,
  stage: Taboo,
  tap: Tap & Pick<Said, "result" | "by">,
  context: Context
): Outcome => {
  const { card, said } = stage;
  if (card?.id !== tap.card) return "movedOn";
  if (!isInTime(stage, tap.at, context)) return "late";
  const { result, by } = tap;
  return withNewCard(game, { ...stage, said: [...said, { card: card.id, word: card.word, result, by }] }, context);
};

// why: a judge may take back the latest word alone, and not one that was given before a word was passed.
export const lastGiven = (said: Said[]) => {
  const heard = [...said].reverse().find(({ result }) => result !== "left");
  return heard?.result === "got" ? heard : null;
};

const takeBack = (game: Game, stage: Taboo, given: Said): Game => {
  const said = stage.said.map((one): Said => (one === given ? { ...one, result: "banned", by: null } : one));
  const changed = onStage(game, stage, { said });
  if (stage.step === "talking") return changed;
  const paid = [given.by, stage.speaker].filter(id => id !== null && personAt(game, id) !== undefined);
  return pay(
    changed,
    "describe",
    paid.flatMap(person => (person === null ? [] : [{ person, points: -DESCRIBED_POINTS }]))
  );
};

// why: the judge has to hear the word before pressing, and by then somebody may already have been given it.
export const banWord = (game: Game, stage: Taboo, tap: Tap, context: Context): Outcome => {
  const { step, card, cardAt, said } = stage;
  if (step !== "talking" && step !== "said") return "movedOn";
  const given = lastGiven(said);
  const isTooSoon = said.length > 0 && tap.card === card?.id && tap.at < cardAt + LATE_BAN_MS;
  if (given !== null && (isTooSoon || tap.card === given.card)) return takeBack(game, stage, given);
  return isTooSoon ? "movedOn" : closeWord(game, stage, { ...tap, result: "banned", by: null }, context);
};

const awardsOf = ({ said, speaker }: Taboo): Award[] => {
  const people = said.flatMap(({ result, by }) => (result === "got" && by !== null ? [by, speaker] : []));
  return [...new Set(people)].map(person => ({
    person,
    points: people.filter(one => one === person).length * DESCRIBED_POINTS,
  }));
};

const endTurn = (game: Game, stage: Taboo): Game => {
  const { card, said } = stage;
  const left: Said[] = card === null ? [] : [{ card: card.id, word: card.word, result: "left", by: null }];
  const done: Taboo = { ...stage, step: "said", card: null, endsAt: null, said: [...said, ...left] };
  const awards = awardsOf(done).filter(({ person }) => personAt(game, person) !== undefined);
  return pay({ ...game, stage: done }, "describe", awards);
};

// what: the host goes on without waiting for the clock.
export const pushTaboo = (game: Game, stage: Taboo, context: Context): Outcome => {
  if (stage.step === "talking") return endTurn(game, stage);
  return stage.step === "said" ? goOn(game, stage, context) : "movedOn";
};

// why: whoever stepped out has their turn at the end of the round.
export const passSpeaker = (game: Game, stage: Taboo, context: Context): Outcome => {
  if (stage.step !== "ready" || stage.queue.length === 0) return "movedOn";
  const queue = isExcused(game, "describe", stage.speaker) ? stage.queue : [...stage.queue, stage.speaker];
  return readyFor(game, { ...stage, queue }, context) ?? "movedOn";
};

export const declineToDescribe = (game: Game, stage: Taboo, context: Context): Outcome =>
  stage.step === "ready"
    ? goOn(spendTurn(game, "describe", stage.speaker), { ...stage, no: stage.no - 1 }, context)
    : "movedOn";

export const stopTaboo = (game: Game, stage: Taboo): Game => {
  const { step, no, speaker, judge } = stage;
  // why: the words of a turn that was cut off count for nobody, because it is played again from its beginning.
  const left = step === "talking" ? withPart(returnTurn(game, "describe", speaker), judge, "judge", -1) : game;
  return no > 1 || step === "said" ? over(left, stage) : { ...left, stage: null };
};

export const stepTaboo = (game: Game, stage: Taboo, context: Context): Game => {
  const { step, speaker, judge, endsAt } = stage;
  if (step === "said" || step === "over") return game;
  if (atTable(game).length < FEWEST_AT_PARTY) return stopTaboo(game, stage);
  if (personAt(game, speaker) === undefined) return goOn(game, { ...stage, no: stage.no - 1 }, context);
  if (personAt(game, judge) === undefined) {
    return onStage(game, stage, { judge: judgeFor(game, speaker, context) ?? speaker });
  }
  return endsAt !== null && context.now >= endsAt + SETTLE_MS ? endTurn(game, stage) : game;
};

export const tabooWake = ({ endsAt }: Taboo) => (endsAt === null ? null : endsAt + SETTLE_MS);

import { drawFresh, pickOne, shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { partsAs, withFewest } from "#game/parts.ts";
import type { Said, Taboo } from "#game/party-types.ts";
import { atTable, award, personAt, phonesHere, withoutEmptySeats } from "#game/people.ts";
import { DESCRIBE_SECONDS, DESCRIBED_POINTS, FEWEST_AT_PARTY, SETTLE_MS } from "#game/rules.ts";
import { tapTime } from "#game/tap-time.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";
import { withPart } from "#game/whose-turn.ts";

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
    endsAt: null,
    said: [],
    gains,
  };
  return { ...game, stage };
};

export const startTaboo = (game: Game, context: Context): Outcome => {
  const table = withoutEmptySeats(game);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  if (context.bank.taboos.length === 0) return "nothingLeft";
  // why: whoever missed their turn when a round was stopped has it in the next one.
  const due = withFewest(atTable(table), partsAs("describe")).map(({ id }) => id);
  const next = { id: context.newId(), no: 1, queue: shuffle(due, context.random), gains: {} };
  return readyFor(table, next, context) ?? "needsThreePlayers";
};

const goOn = (game: Game, stage: Taboo, context: Context): Game =>
  readyFor(game, { ...stage, no: stage.no + 1 }, context) ?? over(game, stage);

const withNewCard = (game: Game, stage: Taboo, { bank, random }: Context): Game => {
  const drawn = drawFresh({ items: bank.taboos, used: game.used.taboos, random });
  if (drawn === null) return onStage(game, stage, { card: null });
  return onStage({ ...game, used: { ...game.used, taboos: drawn.used } }, stage, { card: drawn.item });
};

export const describe = (game: Game, stage: Taboo, context: Context): Outcome => {
  if (stage.step !== "ready") return "movedOn";
  const counted = withPart(withPart(game, stage.speaker, "describe"), stage.judge, "judge");
  const endsAt = context.now + DESCRIBE_SECONDS * 1000;
  return withNewCard(notePlayed(counted, "taboo", context), { ...stage, step: "talking", endsAt }, context);
};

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

// why: the judge has to hear the word before pressing, and by then somebody may already have been given it.
export const banWord = (game: Game, stage: Taboo, tap: Tap, context: Context): Outcome => {
  const last = stage.said.at(-1);
  if (stage.step !== "talking" || last?.card !== tap.card || last.result !== "got") {
    return closeWord(game, stage, { ...tap, result: "banned", by: null }, context);
  }
  return onStage(game, stage, { said: [...stage.said.slice(0, -1), { ...last, result: "banned", by: null }] });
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
  return award({ ...game, stage: done }, awards);
};

// what: the host goes on without waiting for the clock.
export const pushTaboo = (game: Game, stage: Taboo, context: Context): Outcome => {
  if (stage.step === "talking") return endTurn(game, stage);
  return stage.step === "said" ? goOn(game, stage, context) : "movedOn";
};

// why: whoever stepped out has their turn at the end of the round.
export const passSpeaker = (game: Game, stage: Taboo, context: Context): Outcome => {
  if (stage.step !== "ready" || stage.queue.length === 0) return "movedOn";
  return readyFor(game, { ...stage, queue: [...stage.queue, stage.speaker] }, context) ?? "movedOn";
};

export const stopTaboo = (game: Game, stage: Taboo): Game => {
  const hasBegun = stage.no > 1 || stage.step !== "ready";
  if (!hasBegun) return { ...game, stage: null };
  const ended = stage.step === "talking" ? endTurn(game, stage) : game;
  return over(ended, ended.stage?.kind === "taboo" ? ended.stage : stage);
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

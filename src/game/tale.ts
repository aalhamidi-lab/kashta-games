import { drawFresh } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { isExcused, withoutAbsent } from "#game/excused.ts";
import { heldIn, pay, queueFor, returnTurn, spendTurn } from "#game/lap.ts";
import type { Tale } from "#game/party-types.ts";
import { atTable, personAt, withoutEmptySeats, withPerson } from "#game/people.ts";
import {
  BELIEVED_POINTS,
  FEWEST_AT_PARTY,
  JUDGE_SECONDS,
  JUDGED_POINTS,
  SETTLE_MS,
  TELL_SECONDS,
} from "#game/rules.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";
import { endOf } from "#game/writers.ts";

const onStage = (game: Game, stage: Tale, change: Partial<Tale>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

const over = (game: Game, stage: Tale): Game => onStage(game, stage, { step: "over", endsAt: null });

const withTopic = (game: Game, stage: Omit<Tale, "topic">, { bank, random }: Context): Game | null => {
  const drawn = drawFresh({ items: bank.tales, used: game.used.tales, level: game.settings.level, random });
  if (drawn === null) return null;
  return {
    ...game,
    used: { ...game.used, tales: drawn.used },
    stage: { ...stage, topic: drawn.item.text },
  };
};

const readyFor = (game: Game, next: Pick<Tale, "id" | "no" | "queue" | "gains">, context: Context): Game | null => {
  const [teller, ...rest] = next.queue.filter(person => personAt(game, person) !== undefined);
  if (teller === undefined || atTable(game).length < FEWEST_AT_PARTY) return null;
  const { id, no, gains } = next;
  const turn = { kind: "tale", id, no, gains, teller, queue: rest, total: no + rest.length } as const;
  return withTopic(game, { ...turn, step: "ready", isTrue: null, votes: {}, endsAt: null }, context);
};

export const startTale = (game: Game, context: Context): Outcome => {
  const table = withoutAbsent(withoutEmptySeats(game), "tale", context);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  // why: whoever missed their turn when a round was stopped has it in the next one.
  const next = {
    id: context.newId(),
    no: 1,
    queue: queueFor(table, "tale", context.random),
    gains: heldIn(table, "tale"),
  };
  return readyFor(table, next, context) ?? "nothingLeft";
};

const goOn = (game: Game, stage: Tale, context: Context): Game =>
  readyFor(game, { ...stage, no: stage.no + 1 }, context) ?? over(game, stage);

export const changeTale = (game: Game, stage: Tale, context: Context): Outcome =>
  stage.step === "ready" ? (withTopic(game, stage, context) ?? "nothingLeft") : "movedOn";

export const chooseTale = (game: Game, stage: Tale, isTrue: boolean, context: Context): Outcome => {
  if (stage.step !== "ready") return "movedOn";
  const counted = notePlayed(spendTurn(game, "tale", stage.teller), "tale", context);
  return onStage(counted, stage, { step: "telling", isTrue, endsAt: context.now + TELL_SECONDS * 1000 });
};

const votersIn = (game: Game, { teller }: Tale) =>
  atTable(game)
    .map(({ id }) => id)
    .filter(id => id !== teller);

const toVoting = (game: Game, stage: Tale, context: Context): Game =>
  onStage(game, stage, { step: "voting", endsAt: endOf(game, votersIn(game, stage), JUDGE_SECONDS, context) });

export const endTale = (game: Game, stage: Tale, context: Context): Outcome =>
  stage.step === "telling" ? toVoting(game, stage, context) : "movedOn";

export const judgeTale = (game: Game, stage: Tale, person: string, isTrue: boolean): Outcome => {
  if (stage.step !== "voting") return "late";
  if (person in stage.votes) return "alreadyAnswered";
  if (!votersIn(game, stage).includes(person)) return "movedOn";
  return onStage(game, stage, { votes: { ...stage.votes, [person]: isTrue } });
};

const awardsOf = (game: Game, { votes, isTrue, teller }: Tale): Award[] => {
  const voters = Object.keys(votes);
  const right = voters.filter(person => votes[person] === isTrue);
  const fooled = voters.length - right.length;
  const all = [
    ...right.map(person => ({ person, points: JUDGED_POINTS })),
    ...(fooled > 0 ? [{ person: teller, points: fooled * BELIEVED_POINTS }] : []),
  ];
  return all.filter(({ person }) => personAt(game, person) !== undefined);
};

const show = (game: Game, stage: Tale): Game =>
  pay(onStage(game, stage, { step: "shown", endsAt: null }), "tale", awardsOf(game, stage));

// why: a vote that is closed before most have cast theirs would take the turn of whoever told the tale.
export const mayCloseVoting = (game: Game, stage: Tale) =>
  stage.endsAt === null || Object.keys(stage.votes).length * 2 > votersIn(game, stage).length;

// what: the host goes on without waiting for the rest.
export const pushTale = (game: Game, stage: Tale, context: Context): Outcome => {
  switch (stage.step) {
    case "telling":
      return endTale(game, stage, context);
    case "voting":
      return mayCloseVoting(game, stage) ? show(game, stage) : "stillChoosing";
    case "shown":
      return goOn(game, stage, context);
    case "ready":
    case "over":
      return "movedOn";
  }
};

// why: whoever stepped out has their turn at the end of the round.
export const passTeller = (game: Game, stage: Tale, context: Context): Outcome => {
  if (stage.step !== "ready" || stage.queue.length === 0) return "movedOn";
  const queue = isExcused(game, "tale", stage.teller) ? stage.queue : [...stage.queue, stage.teller];
  return readyFor(withPerson(game, stage.teller, { isPassed: true }), { ...stage, queue }, context) ?? "movedOn";
};

export const goOnWithoutTeller = (game: Game, stage: Tale, context: Context): Game =>
  goOn(game, { ...stage, no: stage.no - 1 }, context);

export const stopTale = (game: Game, stage: Tale): Game => {
  const { step, no, teller } = stage;
  const isCut = step === "telling" || step === "voting";
  const left = isCut ? returnTurn(game, "tale", teller) : game;
  return no > 1 || step === "shown" ? over(left, stage) : { ...left, stage: null };
};

const whenLate = (game: Game, stage: Tale, context: Context): Game =>
  stage.step === "telling" ? toVoting(game, stage, context) : show(game, stage);

export const stepTale = (game: Game, stage: Tale, context: Context): Game => {
  const { step, teller, votes, endsAt } = stage;
  if (step === "shown" || step === "over") return game;
  if (atTable(game).length < FEWEST_AT_PARTY) return stopTale(game, stage);
  if (personAt(game, teller) === undefined) return goOn(game, { ...stage, no: stage.no - 1 }, context);
  if (step === "voting" && votersIn(game, stage).every(id => id in votes)) return show(game, stage);
  return endsAt !== null && context.now >= endsAt + SETTLE_MS ? whenLate(game, stage, context) : game;
};

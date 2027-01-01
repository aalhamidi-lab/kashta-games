import { inAsk, inParty, inTurn, type Done } from "#game/done.ts";
import { isTonight } from "#game/evening.ts";
import { payByHand } from "#game/lap.ts";
import type { PartyStage } from "#game/party-types.ts";
import { undoAward } from "#game/people.ts";
import type { Deed, Diary } from "#game/titles-types.ts";
import { topicOf } from "#game/topics.ts";
import type { Award, Game, Outcome, Round, Turn } from "#game/types.ts";

// what: the step at which a party game shows how it went, and each of these comes once in a turn.
const OUT_AT: Record<PartyStage["kind"], string> = {
  outsider: "done",
  taboo: "said",
  bomb: "boom",
  bluff: "shown",
  funny: "shown",
  tale: "shown",
  sketch: "shown",
  dial: "shown",
};

const isRound = (stage: Game["stage"]): stage is Round => stage?.kind === "round";

const inRound = (before: Game["stage"], game: Game, { ask, segment }: Round): Done[] => {
  const wasOut = isRound(before) && before.ask.id === ask.id && before.ask.isRevealed;
  return ask.isRevealed && !wasOut ? inAsk(game, ask, segment) : [];
};

const inRating = (before: Game["stage"], stage: Turn): Done[] => {
  const wasDone = before?.kind === "turn" && before.id === stage.id && before.phase === "done";
  return stage.phase === "done" && !wasDone ? inTurn(stage) : [];
};

const inStep = (before: Game["stage"], stage: PartyStage): Done[] => {
  const wasOut = before?.kind === stage.kind && before.id === stage.id && before.step === stage.step;
  return stage.step === OUT_AT[stage.kind] && !wasOut ? inParty(stage) : [];
};

const justOut = (before: Game["stage"], game: Game): Done[] => {
  const { stage } = game;
  if (stage === null || stage.kind === "closing" || stage.kind === "titles") return [];
  if (isRound(stage)) return inRound(before, game, stage);
  return stage.kind === "turn" ? inRating(before, stage) : inStep(before, stage);
};

const withDone = (diary: Diary, { person, deed, count }: Done): Diary => {
  const deeds = diary.of[person] ?? {};
  return { ...diary, of: { ...diary.of, [person]: { ...deeds, [deed]: Math.max(0, (deeds[deed] ?? 0) + count) } } };
};

const noted = (game: Game, done: Done[], now: number): Game => {
  const changes = done.filter(({ count }) => count !== 0);
  if (changes.length === 0) return game;
  const diary = isTonight(game.diary.at, now) ? game.diary : { at: now, of: {} };
  return { ...game, diary: changes.reduce(withDone, { ...diary, at: now }) };
};

// what: writes down what everyone did, at the moment when a question or a turn shows how it went.
export const noteDeeds = (before: Game, game: Game, now: number): Game =>
  before.stage === game.stage ? game : noted(game, justOut(before.stage, game), now);

// why: around one phone the answers are said aloud, so only the names that the host presses tell who knew.
const deedsByHand = ({ ask, segment }: Round): Deed[] => {
  switch (ask.kind) {
    case "choice": {
      const topic = topicOf(ask.category);
      const knew: Deed[] = topic === undefined ? [] : [topic];
      return segment === "verse" ? knew : [...knew, "right"];
    }
    case "clue":
      return ["prophets"];
    case "line":
      return ["poetry", "right"];
    case "land":
      return ["home", "right"];
    case "word":
    case "mates":
      return [ask.kind];
    default:
      return [];
  }
};

const noteByHand = (game: Game, { person, ask }: Pick<Award, "person" | "ask">, count: 1 | -1, now: number): Game => {
  const { stage, isOnePhone } = game;
  if (!isOnePhone || !isRound(stage) || stage.ask.id !== ask) return game;
  return noted(
    game,
    deedsByHand(stage).map(deed => ({ person, deed, count })),
    now
  );
};

export const giveByHand = (game: Game, person: string, ask: string | undefined, now: number): Outcome => {
  const paid = payByHand(game, person, ask);
  return typeof paid === "string" ? paid : noteByHand(paid, { person, ask }, 1, now);
};

export const takeBack = (game: Game, now: number): Game => {
  const last = game.ledger.at(-1);
  return last === undefined ? game : noteByHand(undoAward(game), last, -1, now);
};

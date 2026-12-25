import { atTable, personAt } from "#game/people.ts";
import { nextAsk } from "#game/round.ts";
import type { Context, Game, Outcome, Person, Round, Topic, Turn } from "#game/types.ts";
import { leftInLap, nextSpeaker, passOver } from "#game/whose-turn.ts";

const chosenBy = ({ ask }: Round, person: string): Topic | null => {
  if (ask.kind !== "choice") return null;
  const option = ask.picks[person]?.option;
  return { kind: "why", text: ask.text, choice: option === undefined ? null : (ask.options[option] ?? null) };
};

// why: whoever has a phone and let the question pass has no choice to explain, and may have one next time.
const didAnswer =
  ({ ask }: Round) =>
  ({ id, device }: Person) =>
    device === null || (ask.kind === "choice" && ask.picks[id] !== undefined);

const callOne = (game: Game, round: Round, context: Context, passed: string | null = null): Game => {
  const speaker = nextSpeaker(game, "poll", { passed, random: context.random, isReady: didAnswer(round) })?.id;
  const topic = speaker === undefined ? null : chosenBy(round, speaker);
  if (speaker === undefined || topic === null) return nextAsk(game, round, context);
  const turn: Turn = {
    kind: "turn",
    id: context.newId(),
    deck: "poll",
    speaker,
    topic,
    isChanged: false,
    phase: "ready",
    endsAt: null,
    ratings: {},
    average: null,
    round,
  };
  return { ...game, stage: turn };
};

// what: what follows an answer: the next question, or after a poll one person who says why they chose what they did.
export const afterAsk = (game: Game, round: Round, context: Context): Game => {
  const isTalkedOver = round.segment === "poll" && atTable(game).length > 1;
  return isTalkedOver ? callOne(game, round, context) : nextAsk(game, round, context);
};

// why: the round ends with the lap, so everyone at the table gets the same chance at its points.
const goOn = (game: Game, round: Round, context: Context) =>
  nextAsk(game, { ...round, total: round.no + leftInLap(game, "poll") }, context);

export const afterWhy = (game: Game, { phase, round }: Turn, ask: string, context: Context): Outcome =>
  round?.ask.id === ask && phase === "done" ? goOn(game, round, context) : "movedOn";

// what: calls someone else for the same answer. Whoever stepped out comes up again at the end of the lap.
export const passWhy = (game: Game, turn: Turn, round: Round, context: Context): Outcome => {
  if (turn.phase !== "ready") return "movedOn";
  const { speaker } = turn;
  const table = passOver(game, turn);
  const isSpent = personAt(table, speaker)?.parts.poll !== personAt(game, speaker)?.parts.poll;
  if (isSpent && leftInLap(table, "poll") === 0) return goOn(table, round, context);
  return callOne(table, round, context, speaker);
};

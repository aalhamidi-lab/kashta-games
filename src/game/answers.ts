import { rightPicks } from "#game/asks/choice.ts";
import { isInOrder } from "#game/asks/line.ts";
import { firstSolver, isOutOfTries, nextLetterAt } from "#game/asks/word.ts";
import { atTable, phonesHere } from "#game/people.ts";
import { close, nextAsk, reveal, runningRound, withAsk } from "#game/round.ts";
import { SETTLE_MS } from "#game/rules.ts";
import { isSameAnswer } from "#game/same-text.ts";
import type { Ask, Context, Game, Outcome, Refusal, Round } from "#game/types.ts";

// what: whether this person has nothing left to do on this question.
export const isDone = (ask: Ask, person: string) => {
  if (ask.kind === "choice") return person in ask.picks;
  return ask.kind === "word" ? person in ask.solved || isOutOfTries(ask, person) : person in ask.tried;
};

interface Tap {
  person: string;
  ask: string;
  at: number;
}

// why: a phone reports when it was tapped, but it can only move that time back as far as a slow connection would.
const tapTime = ({ at }: Tap, { now }: Context) => Math.min(now, Math.max(at, now - SETTLE_MS));

const refusalFor = (ask: Ask, tap: Tap, at: number): Refusal | null => {
  if (at < ask.opensAt) return "tooEarly";
  if (isDone(ask, tap.person)) return "alreadyAnswered";
  return at > (ask.closedAt ?? ask.endsAt) ? "late" : null;
};

const answered = (game: Game, tap: Tap, context: Context, record: (ask: Ask, at: number) => Ask | null): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== tap.ask || round.ask.isRevealed) return "late";

  const at = tapTime(tap, context);
  const refusal = refusalFor(round.ask, tap, at);
  if (refusal !== null) return refusal;

  const ask = record(round.ask, at);
  return ask === null ? "movedOn" : withAsk(game, round, ask);
};

export const pickOption = (game: Game, tap: Tap, option: number, context: Context) =>
  answered(game, tap, context, (ask, at) => {
    if (ask.kind !== "choice" || option >= ask.options.length) return null;
    return { ...ask, picks: { ...ask.picks, [tap.person]: { option, at } } };
  });

export const guessWord = (game: Game, tap: Tap, text: string, context: Context) =>
  answered(game, tap, context, (ask, at) => {
    if (ask.kind !== "word") return null;
    if (isSameAnswer(text, ask.word)) return { ...ask, solved: { ...ask.solved, [tap.person]: at } };
    return { ...ask, tries: { ...ask.tries, [tap.person]: (ask.tries[tap.person] ?? 0) + 1 } };
  });

export const arrangeLine = (game: Game, tap: Tap, order: number[], context: Context) =>
  answered(game, tap, context, (ask, at) => {
    if (ask.kind !== "line") return null;
    return { ...ask, tried: { ...ask.tried, [tap.person]: { at, isRight: isInOrder(ask, order) } } };
  });

const waitingFor = (game: Game, ask: Ask, context: Context) =>
  phonesHere(game, context).filter(({ id }) => !isDone(ask, id));

const isEveryoneIn = (game: Game, ask: Ask, context: Context) =>
  phonesHere(game, context).length > 0 && waitingFor(game, ask, context).length === 0;

// why: the quiz closes on the slowest phone, so nobody can wait to hear the answer from the others.
const isDownToOne = (game: Game, { segment, ask }: Round, context: Context) => {
  const isQuiz = segment === "quiz" || segment === "verse";
  const done = atTable(game).filter(({ id }) => isDone(ask, id)).length;
  return isQuiz && done > 0 && waitingFor(game, ask, context).length <= 1;
};

const winningTap = ({ segment, ask }: Round) => {
  if (ask.kind === "word") return firstSolver(ask)?.at ?? null;
  return segment === "fast" && ask.kind === "choice" ? (rightPicks(ask)[0]?.at ?? null) : null;
};

const closingTime = (game: Game, round: Round, context: Context) => {
  const won = winningTap(round);
  if (won !== null) return won;
  if (context.now >= round.ask.endsAt) return round.ask.endsAt;
  return isDownToOne(game, round, context) || isEveryoneIn(game, round.ask, context) ? context.now : null;
};

const stepOpen = (game: Game, round: Round, context: Context): Game => {
  const { ask } = round;
  const closedAt = closingTime(game, round, context);
  if (closedAt !== null) return close(game, round, closedAt, context);
  if (ask.kind !== "word") return game;

  const letterAt = nextLetterAt(ask);
  const isDue = letterAt !== null && context.now >= letterAt;
  return isDue ? withAsk(game, round, { ...ask, shown: ask.shown + 1 }) : game;
};

const stepClosing = (game: Game, round: Round, context: Context): Game => {
  const { ask } = round;
  const isSettled = context.now >= (ask.revealsAt ?? 0) || isEveryoneIn(game, ask, context);
  if (isSettled) return reveal(game, round, context);

  // why: a faster tap can land after the first one, and it moves the finish line back with it.
  const won = winningTap(round);
  return won !== null && won < (ask.closedAt ?? 0) ? withAsk(game, round, { ...ask, closedAt: won }) : game;
};

export const stepRound = (game: Game, round: Round, context: Context): Game => {
  const { ask, isOver } = round;
  if (isOver) return game;
  if (ask.isRevealed) return ask.nextAt !== null && context.now >= ask.nextAt ? nextAsk(game, round, context) : game;
  return ask.closedAt === null ? stepOpen(game, round, context) : stepClosing(game, round, context);
};

export const roundWake = ({ ask, isOver }: Round) => {
  if (isOver) return null;
  if (ask.isRevealed) return ask.nextAt;
  if (ask.closedAt !== null) return ask.revealsAt;
  const letterAt = ask.kind === "word" ? nextLetterAt(ask) : null;
  return letterAt === null ? ask.endsAt : Math.min(letterAt, ask.endsAt);
};

import { rightPicks } from "#game/asks/choice.ts";
import { nextClueAt } from "#game/asks/clue.ts";
import { isUntold } from "#game/asks/mates.ts";
import { withChosen, withQuestionOut } from "#game/asks/sure.ts";
import { firstSolver, nextLetterAt } from "#game/asks/word.ts";
import { stepDish } from "#game/cooking.ts";
import { atTable } from "#game/people.ts";
import { isDone, isEveryoneIn, isNothingOnItsWay, playersOf, waitingFor } from "#game/players.ts";
import { close, dropTurn, isPlayerGone, reveal, withAsk, withEveryTurn } from "#game/round.ts";
import { LAST_ONE_MS, SETTLE_MS } from "#game/rules.ts";
import type { Ask, Context, Game, RecallAsk, Round, SureAsk } from "#game/types.ts";
import { afterAsk } from "#game/why.ts";

const isLastOne = (game: Game, ask: Ask, context: Context) =>
  atTable(game).filter(({ id }) => isDone(ask, id)).length > 1 && waitingFor(game, ask, context).length <= 1;

// why: closing on the slowest phone keeps it from hearing the answer, but of only two it would never get a chance.
const isDownToOne = (game: Game, { segment, ask }: Round, context: Context) =>
  (segment === "quiz" || segment === "verse") && isLastOne(game, ask, context);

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
  if (ask.kind === "clue") {
    const clueAt = nextClueAt(ask);
    return clueAt !== null && context.now >= clueAt ? withAsk(game, round, { ...ask, shown: ask.shown + 1 }) : game;
  }
  if (ask.kind === "search" && ask.endsAt > context.now + LAST_ONE_MS && isLastOne(game, ask, context))
    return withAsk(game, round, { ...ask, endsAt: context.now + LAST_ONE_MS });
  if (ask.kind !== "word") return game;

  const letterAt = nextLetterAt(ask);
  const isDue = letterAt !== null && context.now >= letterAt;
  return isDue ? withAsk(game, round, { ...ask, shown: ask.shown + 1 }) : game;
};

const stepClosing = (game: Game, round: Round, context: Context): Game => {
  const { ask } = round;
  const isSettled =
    context.now >= (ask.revealsAt ?? 0) || isNothingOnItsWay(game, ask, context) || isEveryoneIn(game, ask, context);
  // why: with the guesses in, everyone waits for one person to say it, and no clock can do that for them.
  if (isSettled && isUntold(ask))
    return ask.revealsAt === null ? game : withAsk(game, round, { ...ask, revealsAt: null });
  if (isSettled) return reveal(game, round, context);

  // why: a faster tap can land after the first one, and it moves the finish line back with it.
  const won = winningTap(round);
  return won !== null && won < (ask.closedAt ?? 0) ? withAsk(game, round, { ...ask, closedAt: won }) : game;
};

const isStillHidden = (ask: Ask): ask is SureAsk | RecallAsk =>
  (ask.kind === "sure" && ask.step !== "out") || (ask.kind === "recall" && ask.step === "looking");

const stepHidden = (game: Game, round: Round, ask: SureAsk | RecallAsk, context: Context): Game => {
  const { now } = context;
  if (ask.kind === "recall") return now >= ask.opensAt ? withAsk(game, round, { ...ask, step: "picking" }) : game;
  const isDue = now >= ask.opensAt;
  if (ask.step === "choosing") {
    return isDue || isEveryoneIn(game, ask, context) ? withAsk(game, round, withChosen(ask, now)) : game;
  }
  return isDue ? withAsk(game, round, withQuestionOut(ask, playersOf(game, ask, context), now)) : game;
};

export const stepRound = (game: Game, round: Round, context: Context): Game => {
  const { ask, isOver } = round;
  if (isOver) return game;
  const turns = withEveryTurn(game, round);
  if (turns !== round) return { ...game, stage: turns };
  if (ask.isRevealed) return ask.nextAt !== null && context.now >= ask.nextAt ? afterAsk(game, round, context) : game;
  // why: whatever comes up for whoever just left would come for nobody, with everyone waiting for the last one.
  if (isPlayerGone(game, ask)) return dropTurn(game, round, context);
  if (isStillHidden(ask)) return stepHidden(game, round, ask, context);
  if (ask.closedAt !== null) return stepClosing(game, round, context);
  return ask.kind === "dish" ? stepDish(game, round, ask, context) : stepOpen(game, round, context);
};

// what: when the next letter of a word, or the next clue about a prophet, comes out by itself.
const nextShownAt = (ask: Ask) => {
  if (ask.kind === "word") return nextLetterAt(ask);
  return ask.kind === "clue" ? nextClueAt(ask) : null;
};

export const roundWake = ({ ask, isOver }: Round) => {
  if (isOver) return null;
  if (ask.isRevealed) return ask.nextAt;
  if (ask.closedAt !== null) return ask.revealsAt;
  if (isStillHidden(ask)) return ask.opensAt;
  if (ask.kind === "dish") return ask.endsAt + SETTLE_MS;
  const letterAt = nextShownAt(ask);
  return letterAt === null ? ask.endsAt : Math.min(letterAt, ask.endsAt);
};

import { choiceAwards, newChoice } from "#game/asks/choice.ts";
import { lineAwards, newLine } from "#game/asks/line.ts";
import type { NewAsk } from "#game/asks/new-ask.ts";
import { newWord, wordAwards } from "#game/asks/word.ts";
import { atTable, award, phonesHere, withoutEmptySeats } from "#game/people.ts";
import {
  COUNTDOWN_MS,
  isChoiceKind,
  isPuzzleKind,
  isRoundKind,
  LEAD_MS,
  PUZZLE_REVEAL_MS,
  PUZZLES_PER_ROUND,
  REVEAL_MS,
  SETTLE_MS,
} from "#game/rules.ts";
import type { Ask, Award, Context, Game, Outcome, Round, RoundKind } from "#game/types.ts";

const newAsk = (game: Game, segment: RoundKind, context: Context): NewAsk | null => {
  if (segment === "word") return newWord(game, context);
  return segment === "line" ? newLine(game, context) : newChoice(game, segment, context);
};

// why: a race needs every phone to start together, so each question waits for a countdown they all share.
const isRace = (segment: RoundKind) => segment === "fast" || isPuzzleKind(segment);

type Progress = Omit<Round, "ask">;

const askNext = (game: Game, progress: Progress, context: Context): Game | null => {
  const { segment, no } = progress;
  const drawn = newAsk(game, segment, context);
  if (drawn === null) return null;

  const opensAt = context.now + (no === 0 || isRace(segment) ? COUNTDOWN_MS : LEAD_MS);
  const ask: Ask = { ...drawn.ask, opensAt, endsAt: opensAt + drawn.seconds * 1000 };
  return { ...game, used: drawn.used, stage: { ...progress, no: no + 1, ask } };
};

const roundLength = ({ settings }: Game, segment: RoundKind) => {
  if (isPuzzleKind(segment)) return PUZZLES_PER_ROUND;
  return segment === "fast" ? settings.fastCount : settings.quizCount;
};

export const startRound = (game: Game, context: Context): Outcome => {
  const { segment, stage } = game;
  if (!isRoundKind(segment)) return "noSegment";
  if (stage?.kind === "round" && !stage.isOver) return "movedOn";

  const total = roundLength(game, segment);
  const progress: Progress = { kind: "round", id: context.newId(), segment, no: 0, total, isOver: false, gains: {} };
  return askNext(withoutEmptySeats(game), progress, context) ?? "nothingLeft";
};

export const runningRound = ({ stage }: Game) => (stage?.kind === "round" && !stage.isOver ? stage : null);

export const withAsk = (game: Game, round: Round, ask: Ask): Game => ({ ...game, stage: { ...round, ask } });

const awardsOf = (round: Round): Award[] => {
  if (round.ask.kind === "word") return wordAwards(round.ask);
  if (round.ask.kind === "line") return lineAwards(round.ask);
  return isChoiceKind(round.segment) ? choiceAwards(round.ask, round.segment) : [];
};

const revealPause = (segment: RoundKind) => (isPuzzleKind(segment) ? PUZZLE_REVEAL_MS : REVEAL_MS);

// why: people discuss a poll, and with no phones the host still has names to press, so there the host moves on.
const isHostPaced = (game: Game, { segment }: Round, context: Context) =>
  segment === "poll" || phonesHere(game, context).length === 0;

export const reveal = (game: Game, round: Round, context: Context): Game => {
  const { now } = context;
  const sitting = new Set(atTable(game).map(({ id }) => id));
  const awards = awardsOf(round).filter(({ person }) => sitting.has(person));
  const nextAt = isHostPaced(game, round, context) ? null : now + revealPause(round.segment);
  const revealed: Ask = { ...round.ask, isRevealed: true, closedAt: round.ask.closedAt ?? now, nextAt, awards };
  return award(withAsk(game, round, revealed), awards);
};

// what: later taps are late from here on. The answer itself shows once taps already on their way have landed.
export const close = (game: Game, round: Round, closedAt: number, { now }: Context) =>
  withAsk(game, round, { ...round.ask, closedAt, revealsAt: Math.min(now, round.ask.endsAt) + SETTLE_MS });

export const nextAsk = (game: Game, round: Round, context: Context): Game => {
  const isLast = round.no >= round.total;
  const next = isLast ? null : askNext(game, round, context);
  return next ?? { ...game, stage: { ...round, isOver: true } };
};

export const stopRound = (game: Game, id: string): Outcome => {
  const round = runningRound(game);
  if (round?.id !== id) return "movedOn";
  const hasResults = round.no > 1 || round.ask.isRevealed;
  return { ...game, stage: hasResults ? { ...round, isOver: true } : null };
};

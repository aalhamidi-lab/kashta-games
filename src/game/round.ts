import { balloonAwards, isHandedAround, newBalloons } from "#game/asks/balloons.ts";
import { choiceAwards, newChoice } from "#game/asks/choice.ts";
import { lineAwards, newLine } from "#game/asks/line.ts";
import type { NewAsk } from "#game/asks/new-ask.ts";
import { newWord, wordAwards } from "#game/asks/word.ts";
import { shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { atTable, award, personAt, phonesHere, withoutEmptySeats } from "#game/people.ts";
import {
  COUNTDOWN_MS,
  HANDOVER_MS,
  isChoiceKind,
  isPuzzleKind,
  isRoundKind,
  LEAD_MS,
  PUZZLE_REVEAL_MS,
  PUZZLES_PER_ROUND,
  REVEAL_MS,
  SETTLE_MS,
  SKIES_PER_ROUND,
  takesTurns,
} from "#game/rules.ts";
import type { Ask, Award, Context, Game, Outcome, Round, RoundKind } from "#game/types.ts";

type Progress = Omit<Round, "ask">;

const newAsk = (game: Game, { segment, no, queue }: Progress, context: Context): NewAsk | null => {
  switch (segment) {
    case "word":
      return newWord(game, context);
    case "line":
      return newLine(game, context);
    case "balloons":
      return newBalloons(game, { no, player: queue[0] ?? null }, context);
    default:
      return newChoice(game, segment, context);
  }
};

// why: a race needs every phone to start together, so each question waits for a countdown they all share.
const isRace = (segment: RoundKind) => segment === "fast" || isPuzzleKind(segment);

const leadTime = ({ segment, no, queue }: Progress) => {
  if (queue.length > 0) return HANDOVER_MS;
  return no === 0 || isRace(segment) ? COUNTDOWN_MS : LEAD_MS;
};

const askNext = (game: Game, progress: Progress, context: Context): Game | null => {
  const drawn = newAsk(game, progress, context);
  if (drawn === null) return null;

  const { no, queue } = progress;
  const opensAt = context.now + leadTime(progress);
  const ask: Ask = { ...drawn.ask, opensAt, endsAt: opensAt + drawn.seconds * 1000 };
  return { ...game, used: drawn.used, stage: { ...progress, no: no + 1, queue: queue.slice(1), ask } };
};

const roundLength = ({ settings }: Game, segment: RoundKind) => {
  if (segment === "balloons") return SKIES_PER_ROUND;
  if (isPuzzleKind(segment)) return PUZZLES_PER_ROUND;
  return segment === "fast" ? settings.fastCount : settings.quizCount;
};

// what: who plays in turn on the one phone there is, in a new order every round. With more phones, nobody has to.
const turnsOnOnePhone = (game: Game, context: Context) => {
  const people = atTable(game).map(({ id }) => id);
  return takesTurns(people.length, phonesHere(game, context).length) ? shuffle(people, context.random) : [];
};

export const startRound = (game: Game, context: Context): Outcome => {
  const { segment, stage } = game;
  if (!isRoundKind(segment)) return "noSegment";
  if (stage?.kind === "round" && !stage.isOver) return "movedOn";
  if (segment === "balloons" && atTable(game).length === 0) return "noPlayers";

  const queue = segment === "balloons" ? turnsOnOnePhone(game, context) : [];
  const total = queue.length > 0 ? queue.length : roundLength(game, segment);
  const start = { kind: "round", id: context.newId(), segment, no: 0, total, isOver: false, gains: {}, queue } as const;
  return askNext(withoutEmptySeats(game), start, context) ?? "nothingLeft";
};

export const runningRound = ({ stage }: Game) => (stage?.kind === "round" && !stage.isOver ? stage : null);

export const withAsk = (game: Game, round: Round, ask: Ask): Game => ({ ...game, stage: { ...round, ask } });

const awardsOf = ({ ask, segment }: Round): Award[] => {
  switch (ask.kind) {
    case "word":
      return wordAwards(ask);
    case "line":
      return lineAwards(ask);
    case "balloons":
      return balloonAwards(ask);
    case "choice":
      return isChoiceKind(segment) ? choiceAwards(ask, segment) : [];
  }
};

const revealPause = (segment: RoundKind) => (isPuzzleKind(segment) ? PUZZLE_REVEAL_MS : REVEAL_MS);

// why: people discuss a poll, and with one phone the host has names to press or a phone to pass on.
const isHostPaced = (game: Game, { segment, ask }: Round, context: Context) =>
  segment === "poll" || isHandedAround(ask) || phonesHere(game, context).length === 0;

export const reveal = (game: Game, round: Round, context: Context): Game => {
  const { now } = context;
  const { ask, gains, segment } = round;
  const sitting = new Set(atTable(game).map(({ id }) => id));
  const awards = awardsOf(round).filter(({ person }) => sitting.has(person));
  const nextAt = isHostPaced(game, round, context) ? null : now + revealPause(segment);
  const revealed: Ask = { ...ask, isRevealed: true, closedAt: ask.closedAt ?? now, nextAt, awards };
  // why: whoever played and took nothing has had their turn as well.
  const taken = isHandedAround(ask) ? { [ask.player]: 0, ...gains } : gains;
  return award(withAsk(notePlayed(game, segment, context), { ...round, gains: taken }, revealed), awards);
};

// what: later taps are late from here on. The answer itself shows once taps already on their way have landed.
export const close = (game: Game, round: Round, closedAt: number, { now }: Context) =>
  withAsk(game, round, { ...round.ask, closedAt, revealsAt: Math.min(now, round.ask.endsAt) + SETTLE_MS });

const withQueue = (round: Round, queue: string[]): Round => ({ ...round, queue, total: round.no + queue.length });

// why: everyone gets one turn. Whoever comes in the middle plays at the end, and whoever has left is passed over.
export const withEveryTurn = (game: Game, round: Round): Round => {
  const { ask, queue, gains } = round;
  if (!isHandedAround(ask)) return round;
  const here = atTable(game).map(({ id }) => id);
  const waiting = queue.filter(id => here.includes(id));
  const late = here.filter(id => id !== ask.player && !(id in gains) && !queue.includes(id));
  const isSame = late.length === 0 && waiting.length === queue.length;
  return isSame ? round : withQueue(round, [...waiting, ...late]);
};

export const nextAsk = (game: Game, round: Round, context: Context): Game => {
  const next = round.no >= round.total ? null : askNext(game, round, context);
  return next ?? { ...game, stage: round.no > 0 ? { ...round, isOver: true } : null };
};

export const isPlayerGone = (game: Game, ask: Ask) => isHandedAround(ask) && personAt(game, ask.player) === undefined;

// why: a turn that nobody played does not count among those of the round.
export const dropTurn = (game: Game, round: Round, context: Context) =>
  nextAsk(game, withQueue({ ...round, no: round.no - 1 }, round.queue), context);

// why: whoever stepped out plays at the end of the round, the way it is with a talk, and loses nothing.
export const passTurn = (game: Game, id: string, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== id || !isHandedAround(round.ask)) return "movedOn";
  if (context.now >= round.ask.opensAt || round.queue.length === 0) return "movedOn";
  return dropTurn(game, { ...round, queue: [...round.queue, round.ask.player] }, context);
};

export const stopRound = (game: Game, id: string): Outcome => {
  const round = runningRound(game);
  if (round?.id !== id) return "movedOn";
  const hasResults = round.no > 1 || round.ask.isRevealed;
  return { ...game, stage: hasResults ? { ...round, isOver: true } : null };
};

import { choiceAwards } from "#game/asks/choice.ts";
import { clueAwards } from "#game/asks/clue.ts";
import { dishAwards } from "#game/asks/dish.ts";
import { globeAwards } from "#game/asks/globe.ts";
import { huntAwards } from "#game/asks/hunt.ts";
import { isHandedAround } from "#game/asks/in-turn.ts";
import { landAwards } from "#game/asks/land.ts";
import { lineAwards } from "#game/asks/line.ts";
import { isStillToBeGuessed, isUntold, matesAwards, withTruth } from "#game/asks/mates.ts";
import { recallAwards } from "#game/asks/recall.ts";
import { searchAwards } from "#game/asks/search.ts";
import { choosesAt, startPurses, sureAwards, withChosen, withSwings } from "#game/asks/sure.ts";
import { wordAwards } from "#game/asks/word.ts";
import { asksIn, boardsIn } from "#game/boards.ts";
import { notePlayed } from "#game/closing.ts";
import { isExcused, withoutAbsent } from "#game/excused.ts";
import { heldIn, isHandPart, lapPartIn, pay, queueFor, spendTurn, withNobodyExcused } from "#game/lap.ts";
import { askNext } from "#game/next-ask.ts";
import { atTable, personAt, phonesHere, withoutEmptySeats, withPerson } from "#game/people.ts";
import { playersOf } from "#game/players.ts";
import { roundLength } from "#game/round-length.ts";
import type { Progress } from "#game/round-types.ts";
import { isChoiceKind, isRoundKind, needsFingers, revealPause, SETTLE_MS, TRAVEL_MS } from "#game/rules.ts";
import { termsFor } from "#game/terms.ts";
import { hadIn, payBoard, queueNow, turnsIn, withPlayers } from "#game/turns.ts";
import type { Ask, Award, Context, Game, MatesAsk, Outcome, Round, RoundKind } from "#game/types.ts";
import { cutTurn } from "#game/whose-turn.ts";

const turnsFor = (game: Game, segment: RoundKind, context: Context) => {
  if (segment === "mates") return queueFor(game, "mates", context.random);
  return needsFingers(segment) ? turnsIn(game, segment, context) : [];
};

const newRound = (table: Game, segment: RoundKind, context: Context): Progress => {
  const queue = turnsFor(table, segment, context);
  const isInTurn = queue.length > 0;
  const boards = isInTurn ? 0 : boardsIn(table, segment, context);
  const isEven = isInTurn && needsFingers(segment);
  const start: Progress = {
    kind: "round",
    id: context.newId(),
    segment,
    no: 0,
    total: isInTurn ? queue.length : roundLength(table, segment),
    isOver: false,
    gains: { ...hadIn(table, segment), ...heldIn(table, lapPartIn(segment)) },
    queue,
    board: 0,
    boards,
    terms: isEven ? termsFor(table, segment, context) : null,
  };
  return boards > 0 ? { ...start, total: asksIn(table, start) } : start;
};

const whyNotStart = (game: Game, segment: RoundKind) => {
  const { stage } = game;
  if (stage?.kind === "round" && !stage.isOver) return "movedOn";
  const count = atTable(game).length;
  if ((needsFingers(segment) || segment === "dish") && count === 0) return "noPlayers";
  return (segment === "mates" || segment === "same") && count < 2 ? "needsTwoPlayers" : null;
};

export const startRound = (game: Game, context: Context): Outcome => {
  const { segment } = game;
  if (!isRoundKind(segment)) return "noSegment";
  const whyNot = whyNotStart(game, segment);
  if (whyNot !== null) return whyNot;

  const part = lapPartIn(segment);
  const seated = withoutAbsent(withoutEmptySeats(game), segment, context);
  const table = part !== null && isHandPart(part) ? withNobodyExcused(seated, part) : seated;
  return askNext(table, newRound(table, segment, context), context) ?? "nothingLeft";
};

export const runningRound = ({ stage }: Game) => (stage?.kind === "round" && !stage.isOver ? stage : null);

export const withAsk = (game: Game, round: Round, ask: Ask): Game => ({ ...game, stage: { ...round, ask } });

const awardsOf = (game: Game, round: Round): Award[] => {
  const { ask, segment } = round;
  switch (ask.kind) {
    case "word":
      return wordAwards(ask);
    case "dish":
      return dishAwards(ask);
    case "line":
      return lineAwards(ask);
    case "land":
      return landAwards(ask);
    case "clue":
      return clueAwards(ask);
    case "recall":
      return recallAwards(ask);
    case "search":
      return searchAwards(ask);
    case "balloons":
    case "whack":
      return huntAwards(ask);
    case "globe":
      return globeAwards(ask);
    case "sure":
      return sureAwards(round, ask, game.people);
    case "mates":
      return matesAwards(ask);
    case "same":
      return [];
    case "choice":
      return isChoiceKind(segment) ? choiceAwards(ask, segment) : [];
  }
};

// why: people talk about what they share, and with one phone the host has names to press or it goes around.
const TALKED_OVER: ReadonlySet<RoundKind> = new Set(["same", "mates"]);

// why: after a poll someone is called to say why, but whoever plays alone goes on when they like.
const isAlone = (game: Game, segment: RoundKind) => segment === "poll" && atTable(game).length < 2;

const isHostPaced = (game: Game, { segment, ask }: Round, context: Context) =>
  TALKED_OVER.has(segment) || isHandedAround(ask) || phonesHere(game, context).length === 0 || isAlone(game, segment);

export const reveal = (game: Game, round: Round, context: Context): Game => {
  const { now } = context;
  const { segment } = round;
  const ask = withTruth(round.ask);
  const sitting = new Set(atTable(game).map(({ id }) => id));
  const isSitting = ({ person }: Award) => sitting.has(person);
  const awards = awardsOf(game, { ...round, ask }).filter(isSitting);
  const purses = ask.kind === "sure" ? startPurses(round, ask).filter(isSitting) : [];
  const nextAt = isHostPaced(game, round, context) ? null : now + revealPause(segment);
  const revealed: Ask = { ...ask, isRevealed: true, closedAt: ask.closedAt ?? now, nextAt, awards };
  const players = withPlayers(game, ask.kind === "sure" ? withSwings(round, awards) : round);
  const shown = withAsk(notePlayed(game, segment, context), players, revealed);
  // why: whoever is asked about cannot guess, so the points of the others wait until everyone has been asked about.
  if (ask.kind === "mates") return pay(spendTurn(shown, "mates", ask.about), "mates", awards);
  return payBoard(shown, round, [...purses, ...awards]);
};

// what: later taps are late from here on. The answer itself shows once taps already on their way have landed.
export const close = (game: Game, round: Round, closedAt: number, context: Context) => {
  const longest = playersOf(game, round.ask, context).length > 0 ? TRAVEL_MS : SETTLE_MS;
  const revealsAt = Math.min(context.now, round.ask.endsAt) + longest;
  return withAsk(game, round, { ...round.ask, closedAt, revealsAt });
};

// what: the host shows what is hidden: the question that everyone is choosing for, or the answer to it.
export const revealNow = (game: Game, id: string, context: Context): Outcome => {
  const { now } = context;
  const round = runningRound(game);
  if (round?.ask.id !== id || round.ask.closedAt !== null) return "movedOn";

  const { ask } = round;
  if (ask.kind === "sure" && ask.step === "choosing" && now >= choosesAt(ask)) {
    return withAsk(game, round, withChosen(ask, now));
  }
  return now < ask.opensAt ? "tooEarly" : close(game, round, now, context);
};

const withQueue = (game: Game, round: Round, queue: string[]): Round => ({
  ...round,
  queue,
  total: asksIn(game, { ...round, queue }),
});

const ownerOf = (ask: Ask) => {
  if (ask.kind === "mates") return ask.about;
  return isHandedAround(ask) ? ask.player : null;
};

const stillToGuess = (game: Game, ask: MatesAsk, queue: string[]) => {
  const here = atTable(game).map(({ id }) => id);
  const late = here.filter(id => id !== ask.about && !queue.includes(id) && isStillToBeGuessed(game, ask, id));
  return [...queue.filter(id => here.includes(id)), ...late];
};

export const withEveryTurn = (game: Game, round: Round): Round => {
  const { ask, queue, total, boards } = round;
  const owner = ownerOf(ask);
  if (owner === null && boards === 0) return round;
  const now = ask.kind === "mates" ? stillToGuess(game, ask, queue) : queueNow(game, round, owner);
  const next = withQueue(game, round, now);
  // why: whoever plays alone has a whole round before them and no queue, and that count stays as it is.
  const isLonely = boards === 0 && atTable(game).length < 2;
  const isSame = now.join(" ") === queue.join(" ") && (isLonely || next.total === total);
  return isSame ? round : next;
};

export const nextAsk = (game: Game, round: Round, context: Context): Game => {
  const next = round.no >= round.total ? null : askNext(game, round, context);
  // why: a lap that was cut ends with its results, also when the last one it waited for is not here.
  const hasResults = round.no > 0 || Object.keys(round.gains).length > 0;
  return next ?? { ...game, stage: hasResults ? { ...round, isOver: true } : null };
};

export const isPlayerGone = (game: Game, ask: Ask) => {
  const owner = ownerOf(ask);
  return owner !== null && personAt(game, owner) === undefined;
};

// why: a turn that nobody played does not count among those of the round.
export const dropTurn = (game: Game, round: Round, context: Context) =>
  nextAsk(game, withQueue(game, { ...round, no: round.no - 1 }, round.queue), context);

// why: whoever stepped out plays at the end of the round, the way it is with a talk, and loses nothing.
export const passTurn = (game: Game, id: string, context: Context): Outcome => {
  const round = runningRound(game);
  // why: whoever does not say it gets another question at the end, or the others would be paid for one turn too many.
  if (round?.ask.id === id && isUntold(round.ask)) {
    const { about } = round.ask;
    const isAway = isExcused(game, "mates", about);
    return dropTurn(game, { ...round, queue: isAway ? round.queue : [...round.queue, about] }, context);
  }
  if (round?.ask.id !== id || !isHandedAround(round.ask)) return "movedOn";
  if (context.now >= round.ask.opensAt || round.queue.length === 0) return "movedOn";
  const { player } = round.ask;
  return dropTurn(withPerson(game, player, { isPassed: true }), { ...round, queue: [...round.queue, player] }, context);
};

export const stopRound = (game: Game, id: string): Outcome => {
  const { stage } = game;
  if (stage?.kind === "turn" && stage.round?.id === id) {
    return { ...cutTurn(game, stage), stage: { ...stage.round, isOver: true } };
  }
  const round = runningRound(game);
  if (round?.id !== id) return "movedOn";
  const hasResults = round.no > 1 || round.ask.isRevealed;
  return { ...game, stage: hasResults ? { ...round, isOver: true } : null };
};

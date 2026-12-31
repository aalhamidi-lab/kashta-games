import { newBalloons } from "#game/asks/balloons.ts";
import { choiceAwards, newChoice } from "#game/asks/choice.ts";
import { clueAwards, newClue } from "#game/asks/clue.ts";
import { dishAwards, newDish } from "#game/asks/dish.ts";
import { globeAwards, newGlobe } from "#game/asks/globe.ts";
import { huntAwards } from "#game/asks/hunt.ts";
import { isHandedAround, slotFor, turnsOnOnePhone } from "#game/asks/in-turn.ts";
import { landAwards, newLand } from "#game/asks/land.ts";
import { lineAwards, newLine } from "#game/asks/line.ts";
import { isStillToBeGuessed, isUntold, matesAwards, newMates, withTruth } from "#game/asks/mates.ts";
import type { NewAsk } from "#game/asks/new-ask.ts";
import { newRecall, recallAwards } from "#game/asks/recall.ts";
import { newSame } from "#game/asks/same.ts";
import { newSearch, searchAwards } from "#game/asks/search.ts";
import { choosesAt, newSure, startPurses, sureAwards, withChosen } from "#game/asks/sure.ts";
import { newWhack } from "#game/asks/whack.ts";
import { newWord, wordAwards } from "#game/asks/word.ts";
import { notePlayed } from "#game/closing.ts";
import { heldIn, lapPartIn, pay, queueFor, spendTurn } from "#game/lap.ts";
import { atTable, award, personAt, phonesHere, withoutEmptySeats } from "#game/people.ts";
import { playersOf } from "#game/players.ts";
import {
  COUNTDOWN_MS,
  DISHES_PER_ROUND,
  HANDOVER_MS,
  HUNTS_PER_ROUND,
  isChoiceKind,
  isHuntKind,
  isPuzzleKind,
  isRoundKind,
  LEAD_MS,
  POLLS_ALONE,
  needsFingers,
  PUZZLES_PER_ROUND,
  revealPause,
  SAMES_PER_ROUND,
  SEARCHES_PER_ROUND,
  SETTLE_MS,
  SURE_MS,
  TRAVEL_MS,
} from "#game/rules.ts";
import type { Ask, Award, Context, Game, Outcome, Round, RoundKind } from "#game/types.ts";
import { cutTurn, leftInLap } from "#game/whose-turn.ts";

type Progress = Omit<Round, "ask">;

const newAsk = (game: Game, progress: Progress, context: Context): NewAsk | null => {
  const { segment } = progress;
  switch (segment) {
    case "word":
      return newWord(game, context);
    case "dish":
      return newDish(game, context);
    case "line":
      return newLine(game, context);
    case "land":
      return newLand(game, context);
    case "prophet":
      return newClue(game, context);
    case "recall":
      return newRecall(game, progress.no, context);
    case "search":
      return newSearch(game, slotFor(game, progress, context), context);
    case "balloons":
      return newBalloons(game, slotFor(game, progress, context), context);
    case "whack":
      return newWhack(game, slotFor(game, progress, context), context);
    case "globe":
      return newGlobe(game, slotFor(game, progress, context), context);
    case "sure":
      return newSure(game, slotFor(game, progress, context), context);
    case "same":
      return newSame(game, progress.no, context);
    case "mates":
      return newMates(game, progress, context);
    default:
      return newChoice(game, segment, context);
  }
};

// why: a race needs every phone to start together, so each question waits for a countdown they all share.
const isRace = (segment: RoundKind) => segment === "fast" || (isPuzzleKind(segment) && segment !== "sure");

const leadTime = ({ segment, no, queue }: Progress) => {
  if (needsFingers(segment) && queue.length > 0) return HANDOVER_MS;
  return no === 0 || isRace(segment) ? COUNTDOWN_MS : LEAD_MS;
};

// why: some questions show something first, and only after it does the part to answer open.
const hiddenFor = (ask: Ask) => {
  if (ask.kind === "sure") return SURE_MS;
  return ask.kind === "recall" ? ask.lookMs : 0;
};

const askNext = (game: Game, progress: Progress, context: Context): Game | null => {
  const drawn = newAsk(game, progress, context);
  if (drawn === null) return null;

  const { no, queue } = progress;
  const startsAt = context.now + leadTime(progress);
  const opensAt = startsAt + hiddenFor(drawn.ask);
  const ask: Ask = { ...drawn.ask, opensAt, endsAt: opensAt + drawn.seconds * 1000 };
  return { ...game, used: drawn.used, stage: { ...progress, no: no + 1, queue: queue.slice(1), ask } };
};

// why: everyone says why once, and a lap that was stopped before its end goes on where it was.
const pollsToCome = (game: Game) => {
  const people = atTable(game).length;
  return people > 1 ? leftInLap(game, "poll") || people : POLLS_ALONE;
};

const roundLength = (game: Game, segment: RoundKind) => {
  const { settings } = game;
  if (segment === "poll") return pollsToCome(game);
  if (isHuntKind(segment)) return HUNTS_PER_ROUND;
  if (segment === "dish") return DISHES_PER_ROUND;
  if (segment === "search") return SEARCHES_PER_ROUND;
  if (isPuzzleKind(segment)) return PUZZLES_PER_ROUND;
  if (segment === "same") return SAMES_PER_ROUND;
  return segment === "fast" ? settings.fastCount : settings.quizCount;
};

const turnsFor = (game: Game, segment: RoundKind, context: Context) => {
  if (segment === "mates") return queueFor(game, "mates", context.random);
  return needsFingers(segment) ? turnsOnOnePhone(game, context) : [];
};

export const startRound = (game: Game, context: Context): Outcome => {
  const { segment, stage } = game;
  if (!isRoundKind(segment)) return "noSegment";
  if (stage?.kind === "round" && !stage.isOver) return "movedOn";
  if ((needsFingers(segment) || segment === "dish") && atTable(game).length === 0) return "noPlayers";
  if ((segment === "mates" || segment === "same") && atTable(game).length < 2) return "needsTwoPlayers";

  const queue = turnsFor(game, segment, context);
  const total = queue.length > 0 ? queue.length : roundLength(game, segment);
  const gains = heldIn(game, lapPartIn(segment));
  const start = { kind: "round", id: context.newId(), segment, no: 0, total, isOver: false, gains, queue } as const;
  return askNext(withoutEmptySeats(game), start, context) ?? "nothingLeft";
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
  const { gains, segment } = round;
  const ask = withTruth(round.ask);
  const sitting = new Set(atTable(game).map(({ id }) => id));
  const isSitting = ({ person }: Award) => sitting.has(person);
  const awards = awardsOf(game, { ...round, ask }).filter(isSitting);
  const purses = ask.kind === "sure" ? startPurses(round, ask).filter(isSitting) : [];
  const nextAt = isHostPaced(game, round, context) ? null : now + revealPause(segment);
  const revealed: Ask = { ...ask, isRevealed: true, closedAt: ask.closedAt ?? now, nextAt, awards };
  // why: whoever played and took nothing has had their turn as well.
  const taken = isHandedAround(ask) ? { [ask.player]: 0, ...gains } : gains;
  const shown = withAsk(notePlayed(game, segment, context), { ...round, gains: taken }, revealed);
  // why: whoever is asked about cannot guess, so the points of the others wait until everyone has been asked about.
  if (ask.kind === "mates") return pay(spendTurn(shown, "mates", ask.about), "mates", awards);
  return award(shown, [...purses, ...awards]);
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

const withQueue = (round: Round, queue: string[]): Round => ({ ...round, queue, total: round.no + queue.length });

const ownerOf = (ask: Ask) => {
  if (ask.kind === "mates") return ask.about;
  return isHandedAround(ask) ? ask.player : null;
};

const isOwedTurn = (game: Game, { ask, gains }: Round, id: string) =>
  ask.kind === "mates" ? isStillToBeGuessed(game, ask, id) : !(id in gains);

// why: everyone gets one turn. Whoever comes in the middle plays at the end, and whoever has left is passed over.
export const withEveryTurn = (game: Game, round: Round): Round => {
  const { ask, queue } = round;
  const owner = ownerOf(ask);
  if (owner === null) return round;
  const here = atTable(game).map(({ id }) => id);
  const waiting = queue.filter(id => here.includes(id));
  const late = here.filter(id => id !== owner && !queue.includes(id) && isOwedTurn(game, round, id));
  const isSame = late.length === 0 && waiting.length === queue.length;
  return isSame ? round : withQueue(round, [...waiting, ...late]);
};

// why: each plays on their own phone once there are two, but whoever has none gets their turn before that.
const withPhonesIn = (game: Game, round: Round, context: Context): Round => {
  const phones = new Set(phonesHere(game, context).map(({ id }) => id));
  const { segment, queue, no } = round;
  const playsTogether = needsFingers(segment) && queue.length > 0 && phones.size > 1;
  if (!playsTogether || !queue.every(id => phones.has(id))) return round;
  return { ...round, queue: [], total: Math.max(roundLength(game, segment), no + 1) };
};

export const nextAsk = (game: Game, before: Round, context: Context): Game => {
  const round = withPhonesIn(game, before, context);
  const next = round.no >= round.total ? null : askNext(game, round, context);
  return next ?? { ...game, stage: round.no > 0 ? { ...round, isOver: true } : null };
};

export const isPlayerGone = (game: Game, ask: Ask) => {
  const owner = ownerOf(ask);
  return owner !== null && personAt(game, owner) === undefined;
};

// why: a turn that nobody played does not count among those of the round.
export const dropTurn = (game: Game, round: Round, context: Context) =>
  nextAsk(game, withQueue({ ...round, no: round.no - 1 }, round.queue), context);

// why: whoever stepped out plays at the end of the round, the way it is with a talk, and loses nothing.
export const passTurn = (game: Game, id: string, context: Context): Outcome => {
  const round = runningRound(game);
  // why: whoever does not say it has been guessed about all the same, and the table goes on without the answer.
  if (round?.ask.id === id && isUntold(round.ask)) {
    return dropTurn(spendTurn(game, "mates", round.ask.about), round, context);
  }
  if (round?.ask.id !== id || !isHandedAround(round.ask)) return "movedOn";
  if (context.now >= round.ask.opensAt || round.queue.length === 0) return "movedOn";
  return dropTurn(game, { ...round, queue: [...round.queue, round.ask.player] }, context);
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

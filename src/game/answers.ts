import { rightPicks } from "#game/asks/choice.ts";
import { withPick } from "#game/asks/globe.ts";
import { hasHitAll, hitRefusal, isHunt, type Hit } from "#game/asks/hunt.ts";
import { isHandedAround } from "#game/asks/in-turn.ts";
import { isInOrder } from "#game/asks/line.ts";
import { firstSolver, isOutOfTries, nextLetterAt } from "#game/asks/word.ts";
import { atTable, personAt, personOn, phonesHere } from "#game/people.ts";
import { close, dropTurn, isPlayerGone, nextAsk, reveal, runningRound, withAsk, withEveryTurn } from "#game/round.ts";
import { SETTLE_MS } from "#game/rules.ts";
import { isSameAnswer } from "#game/same-text.ts";
import type { Actor, Ask, Context, Game, Outcome, Person, Refusal, Round } from "#game/types.ts";

// what: whether this person has nothing left to do on this question.
export const isDone = (ask: Ask, person: string) => {
  switch (ask.kind) {
    case "choice":
    case "globe":
      return person in ask.picks;
    case "word":
      return person in ask.solved || isOutOfTries(ask, person);
    case "line":
      return person in ask.tried;
    case "balloons":
    case "whack":
      return hasHitAll(ask, person);
  }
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

// why: whoever has no phone plays on the host's, and what they get is theirs and not the host's.
export const playerOn = (game: Game, ask: Ask, actor: Actor, context: Context): Person | undefined => {
  const own = personOn(game, actor.device);
  if (!isHandedAround(ask) || own?.id === ask.player) return own;
  const hasOwnPhone = phonesHere(game, context).some(({ id }) => id === ask.player);
  return actor.isHost && !hasOwnPhone ? personAt(game, ask.player) : undefined;
};

interface HitTap extends Hit {
  ask: string;
}

// why: nobody races for a target, so a hit counts by its own time however late it arrives, as long as the end is not out.
export const hitTarget = (game: Game, actor: Actor, tap: HitTap, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== tap.ask || round.ask.isRevealed) return "late";

  const { ask } = round;
  if (!isHunt(ask)) return "late";
  const person = playerOn(game, ask, actor, context);
  if (person === undefined) return ask.player === null ? "notSeated" : "notYourTurn";

  const refusal = hitRefusal(ask, person.id, { target: tap.target, at: Math.min(tap.at, context.now) });
  if (refusal !== null) return refusal;
  const hits = { ...ask.hits, [person.id]: [...(ask.hits[person.id] ?? []), tap.target] };
  return withAsk(game, round, { ...ask, hits });
};

interface PlaceTap {
  ask: string;
  country: string;
  at: number;
}

export const pickCountry = (game: Game, actor: Actor, tap: PlaceTap, context: Context): Outcome => {
  const ask = runningRound(game)?.ask;
  if (ask?.kind !== "globe") return "late";

  const person = playerOn(game, ask, actor, context);
  if (person === undefined) return ask.player === null ? "notSeated" : "notYourTurn";
  return answered(game, { ...tap, person: person.id }, context, (open, at) =>
    open.kind === "globe" ? withPick(open, person.id, { country: tap.country, at }) : null
  );
};

// what: whoever this question waits for: everyone whose phone is here, or the one whose turn it is.
export const playersOf = (game: Game, ask: Ask, context: Context) =>
  isHandedAround(ask) ? atTable(game).filter(({ id }) => id === ask.player) : phonesHere(game, context);

const waitingFor = (game: Game, ask: Ask, context: Context) =>
  playersOf(game, ask, context).filter(({ id }) => !isDone(ask, id));

const isEveryoneIn = (game: Game, ask: Ask, context: Context) =>
  playersOf(game, ask, context).length > 0 && waitingFor(game, ask, context).length === 0;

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
  const turns = withEveryTurn(game, round);
  if (turns !== round) return { ...game, stage: turns };
  if (ask.isRevealed) return ask.nextAt !== null && context.now >= ask.nextAt ? nextAsk(game, round, context) : game;
  // why: whatever comes up for whoever just left would come for nobody, with everyone waiting for the last one.
  if (isPlayerGone(game, ask)) return dropTurn(game, round, context);
  return ask.closedAt === null ? stepOpen(game, round, context) : stepClosing(game, round, context);
};

export const roundWake = ({ ask, isOver }: Round) => {
  if (isOver) return null;
  if (ask.isRevealed) return ask.nextAt;
  if (ask.closedAt !== null) return ask.revealsAt;
  const letterAt = ask.kind === "word" ? nextLetterAt(ask) : null;
  return letterAt === null ? ask.endsAt : Math.min(letterAt, ask.endsAt);
};

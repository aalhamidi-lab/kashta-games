import { withPick } from "#game/asks/globe.ts";
import { hitRefusal, isHunt, type Hit } from "#game/asks/hunt.ts";
import { isHandedAround } from "#game/asks/in-turn.ts";
import { isPlaceInOrder } from "#game/asks/land.ts";
import { isInOrder } from "#game/asks/line.ts";
import { isUntold } from "#game/asks/mates.ts";
import { withFound } from "#game/asks/search.ts";
import { chosenAt, purseOf, sureOf } from "#game/asks/sure.ts";
import { personAt, personOn, phonesHere } from "#game/people.ts";
import { isDone, playerOn } from "#game/players.ts";
import { reveal, runningRound, withAsk } from "#game/round.ts";
import { canPlayFor } from "#game/rules.ts";
import { isSameAnswer } from "#game/same-text.ts";
import { tapTime } from "#game/tap-time.ts";
import type {
  Actor,
  Ask,
  ChoiceAsk,
  ClueAsk,
  Context,
  Game,
  MatesAsk,
  Outcome,
  Refusal,
  SureAsk,
} from "#game/types.ts";

interface Tap {
  person: string;
  ask: string;
  at: number;
}

const refusalFor = (ask: Ask, tap: Tap, at: number): Refusal | null => {
  if (at < ask.opensAt) return "tooEarly";
  if (isDone(ask, tap.person)) return "alreadyAnswered";
  return at > (ask.closedAt ?? ask.endsAt) ? "late" : null;
};

const answered = (game: Game, tap: Tap, context: Context, record: (ask: Ask, at: number) => Ask | null): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== tap.ask || round.ask.isRevealed) return "late";

  const at = tapTime(tap.at, context.now);
  const refusal = refusalFor(round.ask, tap, at);
  if (refusal !== null) return refusal;

  const ask = record(round.ask, at);
  return ask === null ? "movedOn" : withAsk(game, round, ask);
};

export const guessWord = (game: Game, tap: Tap, text: string, context: Context) =>
  answered(game, tap, context, (ask, at) => {
    if (ask.kind !== "word") return null;
    if (isSameAnswer(text, ask.word)) return { ...ask, solved: { ...ask.solved, [tap.person]: at } };
    return { ...ask, tries: { ...ask.tries, [tap.person]: (ask.tries[tap.person] ?? 0) + 1 } };
  });

export const arrangeLine = (game: Game, tap: Tap, order: number[], context: Context) =>
  answered(game, tap, context, (ask, at) => {
    if (ask.kind === "land") {
      return { ...ask, tried: { ...ask.tried, [tap.person]: { at, isRight: isPlaceInOrder(ask, order) } } };
    }
    if (ask.kind !== "line") return null;
    return { ...ask, tried: { ...ask.tried, [tap.person]: { at, isRight: isInOrder(ask, order) } } };
  });

// why: what somebody remembers is sent once, so a second thought cannot fix the first.
export const recallSights = (game: Game, tap: Tap, options: number[], context: Context) => {
  // why: a phone sends what is marked as soon as the time is up, and that is what was marked in time.
  const closedAt = runningRound(game)?.ask.closedAt ?? tap.at;
  return answered(game, { ...tap, at: Math.min(tap.at, closedAt) }, context, (ask, at) => {
    if (ask.kind !== "recall" || ask.step !== "picking") return null;
    const picked = [...new Set(options)].filter(option => option < ask.options.length);
    return { ...ask, picks: { ...ask.picks, [tap.person]: { options: picked, at } } };
  });
};

export const saySame = (game: Game, tap: Tap, isMe: boolean, context: Context) =>
  answered(game, tap, context, (ask, at) =>
    ask.kind === "same" ? { ...ask, said: { ...ask.said, [tap.person]: { isMe, at } } } : null
  );

interface Hand {
  ask: string;
  person: string;
  isUp: boolean;
}

// what: the host puts up the hand of somebody without a phone, or takes it down again, until the next sentence.
export const raiseHand = (game: Game, { ask: id, person, isUp }: Hand, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== id || round.ask.kind !== "same") return "movedOn";
  if (context.now < round.ask.opensAt) return "tooEarly";
  if (personAt(game, person) === undefined) return "unknownPerson";
  if (phonesHere(game, context).some(one => one.id === person)) return "movedOn";
  const said = { ...round.ask.said, [person]: { isMe: isUp, at: context.now } };
  return withAsk(game, round, { ...round.ask, said });
};

const notPlaying = (ask: Ask): Refusal => (isHandedAround(ask) ? "notYourTurn" : "notSeated");

interface OptionTap {
  ask: string;
  option: number;
  at: number;
}

// why: the pictures to remember have options too, but somebody picks several of them at once.
const hasOption = (ask: Ask, option: number): ask is ChoiceAsk | SureAsk | MatesAsk | ClueAsk =>
  "picks" in ask && ask.kind !== "recall" && "options" in ask && option < ask.options.length;

export const pickOption = (game: Game, actor: Actor, tap: OptionTap, context: Context): Outcome => {
  const round = runningRound(game);
  if (round === null) return "late";
  const person = playerOn(game, round.ask, actor, context);
  if (person === undefined) return notPlaying(round.ask);

  return answered(game, { ...tap, person: person.id }, context, (ask, at) => {
    if (!hasOption(ask, tap.option) || isUntold(ask)) return null;
    const picks = { ...ask.picks, [person.id]: { option: tap.option, at } };
    return ask.kind === "sure"
      ? { ...ask, picks, sure: { ...ask.sure, [person.id]: sureOf(ask, person.id) } }
      : { ...ask, picks };
  });
};

interface Truth {
  ask: string;
  option: number;
}

// why: whoever has no phone says it out loud, and only the host can press it for them.
export const tellTruth = (game: Game, actor: Actor, { ask: id, option }: Truth, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== id || !isUntold(round.ask)) return "movedOn";

  const { ask } = round;
  if (!actor.isHost && personOn(game, actor.device)?.id !== ask.about) return "notHost";
  if (context.now < ask.opensAt) return "tooEarly";
  if (option >= ask.options.length) return "movedOn";
  const told = { ...ask, picks: { ...ask.picks, [ask.about]: { option, at: context.now } } };
  return reveal(game, { ...round, ask: told }, context);
};

interface SureTap {
  ask: string;
  points: number;
  at: number;
}

// what: how many points somebody plays for, said before the question is out. It cannot be changed afterwards.
export const saySure = (game: Game, actor: Actor, tap: SureTap, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== tap.ask || round.ask.kind !== "sure") return "movedOn";

  const { ask } = round;
  const person = playerOn(game, ask, actor, context);
  if (person === undefined) return notPlaying(ask);
  if (person.id in ask.sure) return "alreadyAnswered";
  // why: a tap from the last moment may land while the table already reads how sure everyone is.
  const isInTime = ask.step === "chosen" && tapTime(tap.at, context.now) <= chosenAt(ask);
  if (ask.step !== "choosing" && !isInTime) return "movedOn";
  if (!canPlayFor(purseOf(round, person.id), tap.points)) return "movedOn";
  return withAsk(game, round, { ...ask, sure: { ...ask.sure, [person.id]: tap.points } });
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
  if (person === undefined) return notPlaying(ask);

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
  if (person === undefined) return notPlaying(ask);
  return answered(game, { ...tap, person: person.id }, context, (open, at) =>
    open.kind === "globe" ? withPick(open, person.id, { country: tap.country, at }) : null
  );
};

interface Trace {
  ask: string;
  from: number;
  to: number;
  at: number;
}

export const traceWord = (game: Game, actor: Actor, tap: Trace, context: Context): Outcome => {
  const ask = runningRound(game)?.ask;
  if (ask?.kind !== "search") return "late";

  const person = playerOn(game, ask, actor, context);
  if (person === undefined) return notPlaying(ask);
  return answered(game, { ...tap, person: person.id }, context, open =>
    open.kind === "search" ? withFound(open, person.id, tap) : null
  );
};

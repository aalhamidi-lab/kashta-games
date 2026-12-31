import { pickOne, type Random } from "#game/chance.ts";
import { isExcused, isHereNow, missTurn } from "#game/excused.ts";
import { isLapPart, returnTurn, spendTurn } from "#game/lap.ts";
import { partsAs, withFewest, withPart } from "#game/parts.ts";
import { atTable, personAt, withPerson } from "#game/people.ts";
import type { CalledFor, Context, Game, Lap, Person, Turn } from "#game/types.ts";

const allTalks = ({ parts: { friend, letter, describe, judge, tale, mates, ...talks } }: Person) =>
  Object.values(talks).reduce((sum, count) => sum + count, 0);

const orAllOf = (people: Person[], suits: (person: Person) => boolean) => {
  const suited = people.filter(suits);
  return suited.length > 0 ? suited : people;
};

interface Calling {
  passed: string | null;
  random: Random;
  // why: whoever has nothing to say right now may have it later in the same lap.
  isReady?: (person: Person) => boolean;
}

const lapOf = ({ laps }: Game, deck: CalledFor): Partial<Lap> =>
  deck === "hello" || deck === "kind" ? {} : (laps[deck] ?? {});

// what: everyone talks once in a deck before anyone talks twice in it, and chance makes a new order for every lap.
export const nextSpeaker = (game: Game, deck: CalledFor, { passed, random, isReady = () => true }: Calling) => {
  const { had = [], first } = lapOf(game, deck);
  const owed = orAllOf(withFewest(atTable(game), partsAs(deck)), ({ id }) => !had.includes(id));
  const waiting = orAllOf(owed, ({ isPassed }) => !isPassed);
  const due = orAllOf(waiting, isReady);
  const cutOff = due.find(({ id }) => id === first);
  if (cutOff !== undefined) return cutOff;
  // why: nobody ends one lap and starts the next, and whoever talked least in the other decks goes first.
  const others = orAllOf(due, ({ id }) => id !== passed);
  const rested = orAllOf(others, ({ id }) => id !== game.lastSpeaker);
  return pickOne(withFewest(rested, allTalks), random);
};

// what: everyone hears a kind word once before anyone hears a second one. `instead` is the friend to replace.
export const nextFriend = (game: Game, speaker: Person, random: Random, instead: string | null) => {
  const others = atTable(game).filter(({ id }) => id !== speaker.id);
  const friends = orAllOf(others, ({ id }) => id !== instead);
  // why: the last to talk must not be the only one nobody has named, so those who are still to talk are named first.
  const toTalk = new Set(withFewest(friends, partsAs("kind")));
  return pickOne(
    orAllOf(withFewest(friends, partsAs("friend")), friend => toTalk.has(friend)),
    random
  );
};

export const spend = (game: Game, { speaker, deck }: Turn): Game =>
  spendTurn(withPerson(game, speaker, { isPassed: false }), deck, speaker);

// why: a turn counts from the moment the talk begins, so a turn that is left before that is still owed.
export const takeTurn = (game: Game, turn: Turn): Game => {
  const spent = { ...spend(game, turn), lastSpeaker: turn.speaker };
  return turn.topic.kind === "friend" ? withPart(spent, turn.topic.person, "friend") : spent;
};

// why: the host may go somewhere else in the middle of a talk, and whoever was cut off has not had their turn.
export const cutTurn = (game: Game, { phase, deck, speaker, topic }: Turn): Game => {
  if (phase !== "talking" && phase !== "rating") return game;
  const back = returnTurn(game, deck, speaker);
  return topic.kind === "friend" ? withPart(back, topic.person, "friend", -1) : back;
};

const dueIn = (game: Game, deck: CalledFor) =>
  withFewest(atTable(game), partsAs(deck)).filter(({ id }) => !isExcused(game, deck, id));

export const isLastCalled = (game: Game, { deck, speaker }: Pick<Turn, "deck" | "speaker">) =>
  dueIn(game, deck).every(({ id }) => id === speaker);

// why: whoever stepped out plays at the end of the lap, and the host cannot take that turn from a phone that is open.
export const passOver = (game: Game, turn: Turn, context: Context): Game => {
  const { deck, speaker } = turn;
  const isAtEnd = isLastCalled(game, turn) || personAt(game, speaker)?.isPassed === true;
  const later = withPerson(game, speaker, { isPassed: true });
  if (!isAtEnd) return later;
  if (!isLapPart(deck)) return spend(game, turn);
  if (isHereNow(game, speaker, context)) return later;
  return missTurn(withPerson(game, speaker, { isPassed: false }), deck, speaker);
};

export const leftInLap = (game: Game, deck: CalledFor) => {
  const isNew = withFewest(atTable(game), partsAs(deck)).length === atTable(game).length;
  return isNew ? 0 : dueIn(game, deck).length;
};

// why: the lap waits neither for whoever came late nor for whoever is not here, and one screen must not give two counts.
export const turnsLeft = (game: Game, deck: CalledFor) => {
  const lap = isLapPart(deck) ? game.laps[deck] : undefined;
  if (lap === undefined) return leftInLap(game, deck);
  return lap.members.filter(id => personAt(game, id) && !lap.had.includes(id)).length;
};

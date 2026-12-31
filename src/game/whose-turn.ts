import { pickOne, type Random } from "#game/chance.ts";
import { countIn, returnTurn, spendTurn } from "#game/lap.ts";
import { partsAs, withFewest, withPart } from "#game/parts.ts";
import { atTable, personAt, withPerson } from "#game/people.ts";
import type { CalledFor, Game, Lap, Person, Turn } from "#game/types.ts";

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
  const isWaiting = ({ id, isPassed }: Person) => !isPassed && !had.includes(id);
  const waiting = orAllOf(withFewest(atTable(game), partsAs(deck)), isWaiting);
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

const spend = (game: Game, { speaker, deck }: Turn): Game =>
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

// why: whoever stepped out gets their turn at the end of the lap, but a lap that waits for them there would never end.
export const passOver = (game: Game, turn: Turn): Game => {
  const due = withFewest(atTable(game), partsAs(turn.deck));
  const hasPassed = lapOf(game, turn.deck).had?.includes(turn.speaker) ?? false;
  const isAtEnd = due.length === 1 || due.some(({ id, isPassed }) => id === turn.speaker && (isPassed || hasPassed));
  return isAtEnd
    ? spend(game, turn)
    : countIn(withPerson(game, turn.speaker, { isPassed: true }), turn.deck, turn.speaker);
};

export const leftInLap = (game: Game, deck: CalledFor) => {
  const people = atTable(game);
  const due = withFewest(people, partsAs(deck));
  return due.length === people.length ? 0 : due.length;
};

// why: the lap waits neither for whoever came late nor for whoever is not here, and one screen must not give two counts.
export const turnsLeft = (game: Game, deck: CalledFor) => {
  const lap = deck === "hello" || deck === "kind" ? undefined : game.laps[deck];
  if (lap !== undefined) return lap.members.filter(id => personAt(game, id) && !lap.had.includes(id)).length;
  const away = game.excused.filter(({ part, person }) => part === deck && personAt(game, person)).length;
  return Math.max(0, leftInLap(game, deck) - away);
};

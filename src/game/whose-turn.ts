import { pickOne, type Random } from "#game/chance.ts";
import { partsAs, withFewest } from "#game/parts.ts";
import { atTable, withPerson } from "#game/people.ts";
import type { CalledFor, Game, Part, Person, Turn } from "#game/types.ts";

const allTalks = ({ parts: { friend, letter, describe, judge, tale, ...talks } }: Person) =>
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

// what: everyone talks once in a deck before anyone talks twice in it, and chance makes a new order for every lap.
export const nextSpeaker = (game: Game, deck: CalledFor, { passed, random, isReady = () => true }: Calling) => {
  const waiting = orAllOf(withFewest(atTable(game), partsAs(deck)), ({ isPassed }) => !isPassed);
  const due = orAllOf(waiting, isReady);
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

export const withPart = (game: Game, id: string, part: Part): Game => ({
  ...game,
  people: game.people.map(person =>
    person.id === id ? { ...person, parts: { ...person.parts, [part]: person.parts[part] + 1 } } : person
  ),
});

const spend = (game: Game, { speaker, deck }: Turn): Game =>
  withPart(withPerson(game, speaker, { isPassed: false }), speaker, deck);

// why: a turn counts from the moment the talk begins, so a turn that is left before that is still owed.
export const takeTurn = (game: Game, turn: Turn): Game => {
  const spent = { ...spend(game, turn), lastSpeaker: turn.speaker };
  return turn.topic.kind === "friend" ? withPart(spent, turn.topic.person, "friend") : spent;
};

// why: whoever stepped out gets their turn at the end of the lap, but a lap that waits for them there would never end.
export const passOver = (game: Game, turn: Turn): Game => {
  const due = withFewest(atTable(game), partsAs(turn.deck));
  const isAtEnd = due.length === 1 || due.some(({ id, isPassed }) => id === turn.speaker && isPassed);
  return isAtEnd ? spend(game, turn) : withPerson(game, turn.speaker, { isPassed: true });
};

export const leftInLap = (game: Game, deck: CalledFor) => {
  const people = atTable(game);
  const due = withFewest(people, partsAs(deck));
  return due.length === people.length ? 0 : due.length;
};

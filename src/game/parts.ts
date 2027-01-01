import type { Game, LapPart, Part, Person } from "#game/types.ts";

export const NO_PARTS: Record<Part, number> = {
  hello: 0,
  talk: 0,
  story: 0,
  wisdom: 0,
  poll: 0,
  kind: 0,
  friend: 0,
  letter: 0,
  describe: 0,
  judge: 0,
  tale: 0,
  sketch: 0,
  dial: 0,
  mates: 0,
};

// why: a phone that goes around has a queue of its own for every round, so nobody carries a count of those turns.
const isCounted = (part: Part | LapPart): part is Part => part in NO_PARTS;

export const withPart = (game: Game, id: string, part: Part | LapPart, more = 1): Game => {
  if (!isCounted(part)) return game;
  return {
    ...game,
    people: game.people.map(person =>
      person.id === id ? { ...person, parts: { ...person.parts, [part]: person.parts[part] + more } } : person
    ),
  };
};

type Count = (person: Person) => number;

export const partsAs =
  (part: Part | LapPart): Count =>
  ({ parts }) =>
    isCounted(part) ? parts[part] : 0;

export const withFewest = (people: Person[], count: Count) => {
  const fewest = Math.min(...people.map(count));
  return people.filter(person => count(person) === fewest);
};

const ONE_BY_ONE = new Set<Part>(["hello", "talk", "story", "wisdom"]);

export const isOneByOne = (part: Part) => ONE_BY_ONE.has(part);

// why: where people are called one by one, whoever comes after the last of them still gets their turn.
const calledOnArrival = (people: Person[], part: Part, before: number) => {
  const counts = people.length === 0 ? [0] : people.map(partsAs(part));
  return Math.min(Math.max(before, Math.max(...counts) - 1, 0), Math.min(...counts) + 1);
};

// why: whoever comes late joins the lap as it stands, and whoever comes back does not get a second turn in it.
export const partsOnArrival = (people: Person[], before = NO_PARTS): Record<Part, number> => {
  const level = (part: Part) => {
    if (isOneByOne(part)) return calledOnArrival(people, part, before[part]);
    const fewest = people.length === 0 ? 0 : Math.min(...people.map(partsAs(part)));
    return Math.min(Math.max(before[part], fewest), fewest + 1);
  };
  return {
    hello: level("hello"),
    talk: level("talk"),
    story: level("story"),
    wisdom: level("wisdom"),
    poll: level("poll"),
    kind: level("kind"),
    friend: level("friend"),
    letter: level("letter"),
    describe: level("describe"),
    judge: level("judge"),
    tale: level("tale"),
    sketch: level("sketch"),
    dial: level("dial"),
    mates: level("mates"),
  };
};

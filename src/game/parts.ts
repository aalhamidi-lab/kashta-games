import type { Game, Part, Person } from "#game/types.ts";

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
  mates: 0,
};

export const withPart = (game: Game, id: string, part: Part, more = 1): Game => ({
  ...game,
  people: game.people.map(person =>
    person.id === id ? { ...person, parts: { ...person.parts, [part]: person.parts[part] + more } } : person
  ),
});

type Count = (person: Person) => number;

export const partsAs =
  (part: Part): Count =>
  ({ parts }) =>
    parts[part];

export const withFewest = (people: Person[], count: Count) => {
  const fewest = Math.min(...people.map(count));
  return people.filter(person => count(person) === fewest);
};

// why: whoever comes after everyone has said who they are still gets their turn to say it.
const helloOnArrival = (people: Person[], before: number) => {
  const counts = people.length === 0 ? [0] : people.map(partsAs("hello"));
  return Math.min(Math.max(before, Math.max(...counts) - 1, 0), Math.min(...counts) + 1);
};

// why: whoever comes late joins the lap as it stands, and whoever comes back does not get a second turn in it.
export const partsOnArrival = (people: Person[], before = NO_PARTS): Record<Part, number> => {
  const level = (part: Part) => {
    const fewest = people.length === 0 ? 0 : Math.min(...people.map(partsAs(part)));
    return Math.min(Math.max(before[part], fewest), fewest + 1);
  };
  return {
    hello: helloOnArrival(people, before.hello),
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
    mates: level("mates"),
  };
};

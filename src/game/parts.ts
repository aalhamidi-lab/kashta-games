import type { Part, Person } from "#game/types.ts";

export const NO_PARTS: Record<Part, number> = { talk: 0, story: 0, wisdom: 0, kind: 0, friend: 0 };

type Count = (person: Person) => number;

export const partsAs =
  (part: Part): Count =>
  ({ parts }) =>
    parts[part];

export const withFewest = (people: Person[], count: Count) => {
  const fewest = Math.min(...people.map(count));
  return people.filter(person => count(person) === fewest);
};

// why: whoever comes late joins the lap as it stands, and whoever comes back does not get a second turn in it.
export const partsOnArrival = (people: Person[], before = NO_PARTS): Record<Part, number> => {
  const level = (part: Part) => {
    const fewest = people.length === 0 ? 0 : Math.min(...people.map(partsAs(part)));
    return Math.min(Math.max(before[part], fewest), fewest + 1);
  };
  return {
    talk: level("talk"),
    story: level("story"),
    wisdom: level("wisdom"),
    kind: level("kind"),
    friend: level("friend"),
  };
};

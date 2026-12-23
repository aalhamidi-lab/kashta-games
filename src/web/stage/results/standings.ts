import type { PersonView } from "#game/index.ts";

export interface Standing {
  place: number;
  person: PersonView;
}

// what: highest first. Equal points share a place, and the next place skips past them.
export const standings = (people: PersonView[]): Standing[] => {
  const sorted = people.filter(({ isGone, points }) => !isGone || points > 0).sort((a, b) => b.points - a.points);
  return sorted.map(person => ({
    place: 1 + sorted.filter(({ points }) => points > person.points).length,
    person,
  }));
};

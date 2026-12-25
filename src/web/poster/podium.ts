import type { PersonView } from "#game/index.ts";

const STEPS = 3;

export interface Step {
  place: number;
  points: number;
  people: PersonView[];
}

// what: the best three amounts of the evening. Equal points share a step, and the next amount takes the next one.
export const podiumOf = (people: PersonView[]): Step[] => {
  const paid = people.filter(({ points, isGone }) => points > 0 && !isGone);
  const amounts = [...new Set(paid.map(({ points }) => points))].sort((a, b) => b - a).slice(0, STEPS);
  return amounts.map((points, no) => ({
    place: no + 1,
    points,
    people: paid.filter(person => person.points === points),
  }));
};

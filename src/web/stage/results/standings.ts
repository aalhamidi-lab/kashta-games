import type { PersonView } from "#game/index.ts";

export interface Standing {
  // what: null for whoever left. They keep their points, and the places are for those who still play.
  place: number | null;
  person: PersonView;
}

export const isWinner = ({ place, person }: Standing) => place === 1 && person.points > 0;

// what: highest first, and whoever left at the end. Equal points share a place, and the next amount takes the next one.
export const standings = (people: PersonView[]): Standing[] => {
  const sorted = [...people].sort((a, b) => b.points - a.points);
  const here = sorted.filter(({ isGone }) => !isGone);
  const left = sorted.filter(({ isGone, points, held }) => isGone && (points > 0 || held > 0));
  const amounts = [...new Set(here.map(({ points }) => points))];
  return [
    ...here.map(person => ({ place: amounts.indexOf(person.points) + 1, person })),
    ...left.map(person => ({ place: null, person })),
  ];
};

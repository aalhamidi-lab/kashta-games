import type { PersonView } from "#game/index.ts";

export interface Standing {
  // what: null for whoever left. They keep their points, and the places are for those who still play.
  place: number | null;
  person: PersonView;
}

export const isWinner = ({ place, person }: Standing) => place === 1 && person.points > 0;

// what: highest first, and whoever left at the end. Equal points share a place, and the next place skips past them.
export const standings = (people: PersonView[]): Standing[] => {
  const sorted = [...people].sort((a, b) => b.points - a.points);
  const here = sorted.filter(({ isGone }) => !isGone);
  const left = sorted.filter(({ isGone, points }) => isGone && points > 0);
  return [
    ...here.map(person => ({ place: 1 + here.filter(({ points }) => points > person.points).length, person })),
    ...left.map(person => ({ place: null, person })),
  ];
};

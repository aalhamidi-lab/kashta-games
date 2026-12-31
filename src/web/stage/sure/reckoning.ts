import type { PersonView, SureView } from "#game/index.ts";

export const PACE_MS = 650;
const FIRST_MS = 900;

export interface Reckoned {
  person: PersonView;
  points: number;
  stake: number;
}

// what: who won or lost by this question. Whoever dared the most comes out last.
export const reckoningOf = ({ awards, sure }: Pick<SureView, "awards" | "sure">, people: PersonView[]): Reckoned[] =>
  awards
    .flatMap(({ person: id, points }) => {
      const person = people.find(one => one.id === id);
      return person === undefined ? [] : [{ person, points, stake: sure?.[id] ?? Math.abs(points) }];
    })
    .sort((one, other) => one.stake - other.stake);

export const reckonedAt = (place: number) => FIRST_MS + place * PACE_MS;

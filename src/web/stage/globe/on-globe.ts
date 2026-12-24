import type { GlobeView, PersonView } from "#game/index.ts";
import type { Goal } from "#web/globe/live-globe.ts";
import type { Marks, Tone } from "#web/globe/painter.ts";

const MOST_FACES = 5;

const toneOf = (isRight: boolean, points: number): Tone => {
  if (isRight) return "right";
  return points > 0 ? "near" : "wrong";
};

// what: the countries that stand out: what I point at, and once the answer is out, where everyone pressed.
export const marksOn = ({ right, picks }: GlobeView, lit: string | null): Marks => {
  if (right === null) return lit === null ? {} : { [lit]: "lit" };
  const pressed = picks.map(({ country, points }) => [country, toneOf(country === right, points)] as const);
  return { ...Object.fromEntries(pressed), [right]: "right" };
};

// why: a phone shows its own press beside the answer, and the television in front of everyone shows them all.
export const goalFor = ({ right, picks }: GlobeView, isShown: (person: string) => boolean): Goal | null => {
  if (right === null) return null;
  const shown = picks.filter(({ person }) => isShown(person));
  return { country: right, others: shown.map(({ country }) => country).filter(country => country !== right) };
};

interface Crowd {
  country: string;
  faces: Pick<PersonView, "id" | "face" | "name">[];
  more: number;
}

// what: who pressed each country, with the faces that there is room for.
export const crowdsOn = ({ picks }: GlobeView, people: PersonView[]): Crowd[] =>
  [...new Set(picks.map(({ country }) => country))].map(country => {
    const here = picks
      .filter(pick => pick.country === country)
      .flatMap(({ person }) => people.find(({ id }) => id === person) ?? [])
      .map(({ id, face, name }) => ({ id, face, name }));
    const faces = here.length > MOST_FACES ? here.slice(0, MOST_FACES - 1) : here;
    return { country, faces, more: here.length - faces.length };
  });

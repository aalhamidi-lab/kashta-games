import { pickOne } from "#game/chance.ts";
import { partsAs, withFewest } from "#game/parts.ts";
import { atTable } from "#game/people.ts";
import type { Context, Game, Person } from "#game/types.ts";

const byLetters = partsAs("letter");

// why: around one phone everybody sits at it.
const isWithUs = ({ device }: Person, { present }: Context) => device === null || present.has(device);

// why: a letter waits ten seconds, so nobody is asked whose phone is closed, as long as somebody else is there.
const readyIn = (game: Game, context: Context) => {
  const people = atTable(game);
  const ready = people.filter(person => isWithUs(person, context));
  return ready.length > 0 ? ready : people;
};

export const canTakeLetter = (game: Game, id: string, context: Context) =>
  readyIn(game, context).some(person => person.id === id);

// what: everyone picks one letter before anyone picks another, through all the words, in a new order every lap.
export const nextForLetter = (game: Game, before: string | null, context: Context) => {
  const due = withFewest(readyIn(game, context), byLetters);
  const others = due.filter(({ id }) => id !== before);
  return pickOne(others.length > 0 ? others : due, context.random)?.id ?? null;
};

// why: whoever was away for a few laps goes on from where the table is, and does not get them all in a row.
export const takeLetterTurn = (game: Game, id: string, context: Context): Game => {
  const ready = new Set(readyIn(game, context).map(person => person.id));
  const fewest = Math.min(...atTable(game).flatMap(person => (ready.has(person.id) ? [byLetters(person)] : [])));
  const lettersOf = (person: Person) => {
    if (person.id === id) return byLetters(person) + 1;
    return ready.has(person.id) ? byLetters(person) : Math.max(byLetters(person), fewest);
  };
  return {
    ...game,
    people: game.people.map(person => ({ ...person, parts: { ...person.parts, letter: lettersOf(person) } })),
  };
};

import type { Slot } from "#game/asks/in-turn.ts";
import { ACROSS, DOWN, EVERY_WAY, lineBetween, SLANTED, type Step } from "#game/asks/letter-lines.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { hideWords, wordBetween } from "#game/asks/search-grid.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { stepOf, type Ladder } from "#game/ladder.ts";
import { FIND_POINTS, FOUND_ALL_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, SearchAsk } from "#game/types.ts";

interface Grid {
  size: number;
  count: number;
  seconds: number;
  steps: readonly Step[];
}

const STRAIGHT = [ACROSS, DOWN];

// what: each grid of a round hides more words, or in more ways, than the one before it.
const GRIDS: Ladder<Grid> = {
  mixed: [
    { size: 7, count: 5, seconds: 60, steps: STRAIGHT },
    { size: 8, count: 6, seconds: 70, steps: [...STRAIGHT, SLANTED] },
    { size: 8, count: 7, seconds: 80, steps: EVERY_WAY },
  ],
  easy: [
    { size: 7, count: 4, seconds: 70, steps: STRAIGHT },
    { size: 7, count: 5, seconds: 80, steps: STRAIGHT },
    { size: 7, count: 6, seconds: 90, steps: STRAIGHT },
  ],
  medium: [
    { size: 8, count: 5, seconds: 60, steps: [...STRAIGHT, SLANTED] },
    { size: 8, count: 6, seconds: 70, steps: [...STRAIGHT, SLANTED] },
    { size: 8, count: 7, seconds: 80, steps: [...STRAIGHT, SLANTED] },
  ],
  hard: [
    { size: 8, count: 6, seconds: 50, steps: EVERY_WAY },
    { size: 8, count: 7, seconds: 60, steps: EVERY_WAY },
    { size: 8, count: 7, seconds: 50, steps: EVERY_WAY },
  ],
};
// why: when one phone goes around it has to be as hard for everyone, and the others are waiting.
const IN_TURN: Ladder<Grid> = {
  mixed: [{ size: 7, count: 5, seconds: 45, steps: [...STRAIGHT, SLANTED] }],
  easy: [{ size: 7, count: 4, seconds: 50, steps: STRAIGHT }],
  medium: [{ size: 8, count: 5, seconds: 45, steps: [...STRAIGHT, SLANTED] }],
  hard: [{ size: 8, count: 6, seconds: 45, steps: EVERY_WAY }],
};

export const newSearch = (game: Game, { no, player, isTurn, grade }: Slot, context: Context): NewAsk | null => {
  const { bank, random, newId } = context;
  const level = game.settings.level ?? grade;
  const drawn = drawFresh({ items: bank.searches, used: game.used.searches, level, random });
  if (drawn === null) return null;

  const { topic, words } = drawn.item;
  const { size, count, seconds, steps } = stepOf(isTurn ? IN_TURN : GRIDS, game.settings.level, no);
  const grid = hideWords({ words: shuffle(words, random).slice(0, count), size, steps }, random);
  return {
    used: { ...game.used, searches: drawn.used },
    ask: { ...UNTIMED, kind: "search", id: newId(), topic, player, ...grid, found: {}, first: null, isEven: isTurn },
    seconds,
  };
};

export const hasFoundAll = ({ words, found }: SearchAsk, person: string) =>
  (found[person]?.length ?? 0) >= words.length;

// what: the question with one more word for this person, or null when no new word lies between the two cells.
export const withFound = (ask: SearchAsk, person: string, { from, to }: { from: number; to: number }) => {
  const names = ask.words.map(({ word }) => word);
  const word = wordBetween(ask.letters, names, lineBetween(from, to, ask.size));
  const before = ask.found[person] ?? [];
  if (word === -1 || before.includes(word)) return null;
  const next = { ...ask, found: { ...ask.found, [person]: [...before, word] } };
  return { ...next, first: ask.first ?? (hasFoundAll(next, person) ? person : null) };
};

export const searchPoints = (ask: SearchAsk, person: string) => {
  // why: whoever plays in turn has nobody to be faster than, so there everyone who finds all of them gets the extra.
  const isExtra = ask.isEven ? hasFoundAll(ask, person) : ask.first === person;
  return (ask.found[person]?.length ?? 0) * FIND_POINTS + (isExtra ? FOUND_ALL_POINTS : 0);
};

export const searchAwards = (ask: SearchAsk): Award[] =>
  Object.keys(ask.found)
    .map(person => ({ person, points: searchPoints(ask, person) }))
    .sort((a, b) => b.points - a.points);

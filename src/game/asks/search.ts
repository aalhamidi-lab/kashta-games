import type { Slot } from "#game/asks/in-turn.ts";
import { ACROSS, DOWN, EVERY_WAY, lineBetween, SLANTED } from "#game/asks/letter-lines.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { hideWords, wordBetween } from "#game/asks/search-grid.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { FIND_POINTS, FOUND_ALL_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, SearchAsk } from "#game/types.ts";

// what: each grid of a round hides more words, in more ways, than the one before it.
const LEVELS = [
  { size: 7, count: 5, seconds: 60, steps: [ACROSS, DOWN] },
  { size: 8, count: 6, seconds: 70, steps: [ACROSS, DOWN, SLANTED] },
  { size: 8, count: 7, seconds: 80, steps: EVERY_WAY },
] as const;
// why: when one phone goes around it has to be as hard for everyone, and the others are waiting.
const SAME_FOR_ALL = { size: 7, count: 5, seconds: 45, steps: [ACROSS, DOWN, SLANTED] } as const;

export const newSearch = (game: Game, { no, player, isTurn }: Slot, context: Context): NewAsk | null => {
  const { bank, random, newId } = context;
  const drawn = drawFresh({ items: bank.searches, used: game.used.searches, random });
  if (drawn === null) return null;

  const { topic, words } = drawn.item;
  const { size, count, seconds, steps } = (isTurn ? null : LEVELS[Math.min(no, LEVELS.length - 1)]) ?? SAME_FOR_ALL;
  const grid = hideWords({ words: shuffle(words, random).slice(0, count), size, steps }, random);
  return {
    used: { ...game.used, searches: drawn.used },
    ask: { ...UNTIMED, kind: "search", id: newId(), topic, player, ...grid, found: {}, first: null },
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

export const searchPoints = ({ found, first }: SearchAsk, person: string) =>
  (found[person]?.length ?? 0) * FIND_POINTS + (first === person ? FOUND_ALL_POINTS : 0);

export const searchAwards = (ask: SearchAsk): Award[] =>
  Object.keys(ask.found)
    .map(person => ({ person, points: searchPoints(ask, person) }))
    .sort((a, b) => b.points - a.points);

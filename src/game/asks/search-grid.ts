import { cellsFrom, linesOf, type Wanted } from "#game/asks/letter-lines.ts";
import { rudeLines } from "#game/asks/rude-words.ts";
import { pickOne, shuffle, type Random } from "#game/chance.ts";

export interface HiddenWord {
  word: string;
  cells: number[];
}

export interface LetterGrid {
  size: number;
  letters: string[];
  words: HiddenWord[];
}

const FILLERS = Array.from("ابتجحدرزسشصطعغفقكلمنهوي");
const TRIES = 40;
const WASHES = 30;

// what: which of the words stands between two cells. A finger may begin at either end of it.
export const wordBetween = (letters: string[], words: string[], cells: number[]) => {
  const read = cells.map(cell => letters[cell] ?? "");
  const both = new Set([read.join(""), [...read].reverse().join("")]);
  return words.findIndex(word => both.has(word));
};

const placeFor = (word: string, taken: (string | null)[], { size, steps }: Wanted, random: Random) => {
  const letters = Array.from(word);
  // why: a way is chosen first, or the long words would nearly always lie the way that has the most room.
  for (const step of shuffle(steps, random)) {
    const fits = [...taken.keys()].flatMap(start => {
      const cells = cellsFrom(start, step, letters.length, size);
      const isFree = cells?.every((cell, along) => [null, letters[along]].includes(taken[cell] ?? null)) ?? false;
      return cells !== null && isFree ? [cells] : [];
    });
    const place = pickOne(fits, random);
    if (place !== undefined) return place;
  }
  return null;
};

const isWithinOne = (cells: number[], words: HiddenWord[]) =>
  words.some(word => cells.every(cell => word.cells.includes(cell)));

const rudeIn = ({ letters, size, words }: LetterGrid) =>
  rudeLines(letters, size).filter(cells => !isWithinOne(cells, words));

// what: changes the letters between the words until they spell nothing rude.
const washed = (grid: LetterGrid, isLoose: (cell: number) => boolean, letter: () => string) => {
  let { letters } = grid;
  for (let tries = 0; tries < WASHES; tries += 1) {
    const loose = new Set(rudeIn({ ...grid, letters }).flatMap(cells => cells.find(isLoose) ?? []));
    if (loose.size === 0) break;
    letters = letters.map((old, cell) => (loose.has(cell) ? letter() : old));
  }
  return { ...grid, letters };
};

const hidden = (wanted: Wanted, random: Random): LetterGrid => {
  const { words, size } = wanted;
  const taken = Array<string | null>(size * size).fill(null);
  const placed: HiddenWord[] = [];
  // why: the longest have the fewest places to lie in, so they go first.
  for (const word of [...words].sort((a, b) => b.length - a.length)) {
    const cells = placeFor(word, taken, wanted, random);
    if (cells === null) continue;
    for (const [along, letter] of Array.from(word).entries()) taken[cells[along] ?? 0] = letter;
    placed.push({ word, cells });
  }
  // why: a letter with a hamza would stand out if only the words had one, so the words lend some of theirs.
  const fillers = [...FILLERS, ...Array.from(words.join(""))];
  const filler = () => pickOne(fillers, random) ?? "ا";
  const letters = taken.map(letter => letter ?? filler());
  return washed({ size, letters, words: shuffle(placed, random) }, cell => taken[cell] === null, filler);
};

const timesIn = ({ letters, size }: LetterGrid, word: string) =>
  linesOf(Array.from(word).length, size).filter(cells => wordBetween(letters, [word], cells) === 0).length;

const isClean = (grid: LetterGrid, words: string[]) =>
  grid.words.length === words.length && words.every(word => timesIn(grid, word) === 1) && rudeIn(grid).length === 0;

// why: every word lies there once. The owner may write words that never do, and a poorer square is better than none.
export const hideWords = (wanted: Wanted, random: Random): LetterGrid => {
  let grid = hidden(wanted, random);
  for (let tries = 0; tries < TRIES && !isClean(grid, wanted.words); tries += 1) grid = hidden(wanted, random);
  return grid;
};

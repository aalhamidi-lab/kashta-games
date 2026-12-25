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

interface Step {
  row: number;
  column: number;
}

// why: the first column is on the right, as people read, so a word never runs against the way it is written.
export const ACROSS: Step = { row: 0, column: 1 };
export const DOWN: Step = { row: 1, column: 0 };
export const SLANTED: Step = { row: 1, column: 1 };
export const SLANTED_BACK: Step = { row: 1, column: -1 };

const FILLERS = Array.from("ابتجحدرزسشصطعغفقكلمنهوي");
const TRIES = 40;

// what: the cells from one to another when they lie on a straight line, and nothing when they do not.
export const lineBetween = (from: number, to: number, size: number) => {
  const rows = Math.floor(to / size) - Math.floor(from / size);
  const columns = (to % size) - (from % size);
  const length = Math.max(Math.abs(rows), Math.abs(columns));
  const isStraight = rows === 0 || columns === 0 || Math.abs(rows) === Math.abs(columns);
  if (!isStraight) return [];
  const step = Math.sign(rows) * size + Math.sign(columns);
  return Array.from({ length: length + 1 }, (_, along) => from + along * step);
};

// what: which of the words stands between two cells. A finger may begin at either end of it.
export const wordBetween = (letters: string[], words: string[], cells: number[]) => {
  const read = cells.map(cell => letters[cell] ?? "");
  const both = new Set([read.join(""), [...read].reverse().join("")]);
  return words.findIndex(word => both.has(word));
};

const cellsFrom = (start: number, { row, column }: Step, length: number, size: number) => {
  const lastRow = Math.floor(start / size) + row * (length - 1);
  const lastColumn = (start % size) + column * (length - 1);
  const isInside = lastRow < size && lastColumn < size && lastColumn >= 0;
  return isInside ? Array.from({ length }, (_, along) => start + along * (row * size + column)) : null;
};

const placeFor = (word: string, taken: (string | null)[], steps: readonly Step[], random: Random) => {
  const size = Math.sqrt(taken.length);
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

const hidden = (words: string[], size: number, steps: readonly Step[], random: Random): LetterGrid => {
  const taken = Array<string | null>(size * size).fill(null);
  const placed: HiddenWord[] = [];
  // why: the longest have the fewest places to lie in, so they go first.
  for (const word of [...words].sort((a, b) => b.length - a.length)) {
    const cells = placeFor(word, taken, steps, random);
    if (cells === null) continue;
    for (const [along, letter] of Array.from(word).entries()) taken[cells[along] ?? 0] = letter;
    placed.push({ word, cells });
  }
  // why: a letter with a hamza would stand out if only the words had one, so the words lend some of theirs.
  const fillers = [...FILLERS, ...Array.from(words.join(""))];
  const letters = taken.map(letter => letter ?? pickOne(fillers, random) ?? "ا");
  return { size, letters, words: shuffle(placed, random) };
};

const timesIn = ({ letters, size }: LetterGrid, word: string) => {
  const length = Array.from(word).length;
  const steps = [ACROSS, DOWN, SLANTED, SLANTED_BACK];
  const lines = [...letters.keys()].flatMap(start => steps.map(step => cellsFrom(start, step, length, size) ?? []));
  return lines.filter(cells => wordBetween(letters, [word], cells) === 0).length;
};

const isClean = (grid: LetterGrid, words: string[]) =>
  grid.words.length === words.length && words.every(word => timesIn(grid, word) === 1);

interface Wanted {
  words: string[];
  size: number;
  steps: readonly Step[];
}

// why: every word lies there once. The owner may write words that never do, and a poorer square is better than none.
export const hideWords = ({ words, size, steps }: Wanted, random: Random): LetterGrid => {
  let grid = hidden(words, size, steps, random);
  for (let tries = 0; tries < TRIES && !isClean(grid, words); tries += 1) grid = hidden(words, size, steps, random);
  return grid;
};

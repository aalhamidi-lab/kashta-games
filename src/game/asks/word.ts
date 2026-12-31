import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { FULL_POINTS, LETTER_MS, MIN_WORD_POINTS, WORD_TRIES } from "#game/rules.ts";
import type { Award, Context, Game, WordAsk } from "#game/types.ts";

const MAX_SECONDS = 120;
const SECONDS_AFTER_LAST_LETTER = 12;

const letterPlaces = (word: string) => Array.from(word).flatMap((letter, place) => (letter === " " ? [] : [place]));

// why: at least two letters, and at least a third of the word, always stay hidden.
export const mostLetters = (word: string) => {
  const { length } = letterPlaces(word);
  return Math.max(0, length - Math.max(2, Math.ceil(length / 3)));
};

export const newWord = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.words, used: game.used.words, level: game.settings.level, random });
  if (drawn === null) return null;

  const { hint, word } = drawn.item;
  const order = shuffle(letterPlaces(word), random);
  const seconds = ((mostLetters(word) + 1) * LETTER_MS) / 1000 + SECONDS_AFTER_LAST_LETTER;
  return {
    used: { ...game.used, words: drawn.used },
    ask: { ...UNTIMED, kind: "word", id: newId(), hint, word, order, shown: 0, tries: {}, solved: {} },
    seconds: Math.min(MAX_SECONDS, seconds),
  };
};

export const lettersDue = ({ word, opensAt }: Pick<WordAsk, "word" | "opensAt">, at: number) =>
  Math.min(mostLetters(word), Math.max(0, Math.floor((at - opensAt) / LETTER_MS)));

export const nextLetterAt = (ask: WordAsk) =>
  ask.shown < mostLetters(ask.word) ? ask.opensAt + (ask.shown + 1) * LETTER_MS : null;

export const wordWorth = (letters: number) => Math.max(MIN_WORD_POINTS, FULL_POINTS - letters);

export const isOutOfTries = ({ tries }: WordAsk, person: string) => (tries[person] ?? 0) >= WORD_TRIES;

export const firstSolver = ({ solved }: WordAsk) =>
  Object.entries(solved)
    .map(([person, at]) => ({ person, at }))
    .sort((a, b) => a.at - b.at)
    .at(0);

export const wordAwards = (ask: WordAsk): Award[] => {
  const winner = firstSolver(ask);
  if (winner === undefined) return [];
  return [{ person: winner.person, points: wordWorth(lettersDue(ask, winner.at)) }];
};

// what: what the table may see of the word: a gap for a space, null for a letter still hidden.
export const cellsOf = ({ word, order, shown, isRevealed }: WordAsk) => {
  const open = new Set(order.slice(0, shown));
  return Array.from(word, (letter, place) => (letter === " " || isRevealed || open.has(place) ? letter : null));
};

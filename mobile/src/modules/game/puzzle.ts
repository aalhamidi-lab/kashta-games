import type { Bank, Content } from "@/modules/content";
import { pickFresh, shuffle, type Random } from "@/modules/game/chance";
import { COUNTDOWN_MS, type Prepared } from "@/modules/game/fast";
import type { Game, Inputs, LinePuzzle, PuzzleKind, PuzzleRound, Winner, WordPuzzle } from "@/modules/game/game.types";
import { REVEAL_PAUSE_MS } from "@/modules/game/quiz";
import { addPoints } from "@/modules/game/scores";
import { isPuzzleKind } from "@/modules/game/segments";

export const PUZZLES_PER_ROUND = 5;
const PUZZLE_REVEAL_PAUSE_MS = REVEAL_PAUSE_MS + 2000;
const LETTER_EVERY_MS = 6000;
const MAX_WORD_POINTS = 10;
const MIN_WORD_POINTS = 4;
const FIRST_LINE_POINTS = 10;
const LATER_LINE_POINTS = 5;
const MAX_SECONDS = 120;
const MAX_SHUFFLES = 6;

interface Riddle {
  q: WordPuzzle | LinePuzzle;
  answer: string;
}

const letterIndexes = (word: string) => Array.from(word).flatMap((letter, index) => (letter === " " ? [] : [index]));

const mostLetters = (count: number) => Math.max(0, count - Math.max(2, Math.ceil(count / 3)));

export const lettersDue = ({ cap, go }: WordPuzzle, now: number) =>
  Math.min(cap, Math.max(0, Math.floor((now - go) / LETTER_EVERY_MS)));

export const wordPoints = (lettersShown: number) => Math.max(MIN_WORD_POINTS, MAX_WORD_POINTS - lettersShown);

export const lineWords = (verse: string) => verse.replace("|", " ").split(/\s+/).filter(Boolean);

const timed = (now: number, secs: number) => {
  const go = now + COUNTDOWN_MS;
  return { secs, go, end: go + secs * 1000, done: false, winner: null };
};

const wordRiddle = ({ bank }: Content, k: number, inputs: Inputs): Riddle => {
  const { hint, word } = bank.words[k] ?? { hint: "", word: "" };
  const letters = letterIndexes(word);
  const cap = mostLetters(letters.length);
  const secs = Math.min(MAX_SECONDS, ((cap + 1) * LETTER_EVERY_MS) / 1000 + 12);
  return {
    answer: word,
    q: {
      rid: inputs.newId(),
      kind: "word",
      k,
      hint,
      shape: Array.from(word, letter => (letter === " " ? " " : "")),
      ord: shuffle(letters, inputs.random),
      show: {},
      cap,
      ...timed(inputs.now, secs),
    },
  };
};

const outOfOrder = (words: string[], random: Random, triesLeft = MAX_SHUFFLES): string[] => {
  const mixed = shuffle(words, random);
  const isSame = mixed.join(" ") === words.join(" ");
  return isSame && triesLeft > 1 ? outOfOrder(words, random, triesLeft - 1) : mixed;
};

const lineRiddle = ({ bank }: Content, k: number, inputs: Inputs): Riddle => {
  const { verse, poet } = bank.lines[k] ?? { verse: "", poet: "" };
  const words = lineWords(verse);
  const secs = Math.min(MAX_SECONDS, 25 + words.length * 4);
  return {
    answer: words.join(" "),
    q: {
      rid: inputs.newId(),
      kind: "line",
      k,
      toks: outOfOrder(words, inputs.random),
      poet,
      ...timed(inputs.now, secs),
    },
  };
};

const keysOf = ({ bank }: Content, kind: PuzzleKind) =>
  kind === "word" ? bank.words.map(({ word }) => `word:${word}`) : bank.lines.map(({ verse }) => `line:${verse}`);

export const nextPuzzle = (game: Game, content: Content, inputs: Inputs): Prepared => {
  const round = game.puz;
  if (round === null) return { game, secret: null };

  const drawn = pickFresh({
    items: keysOf(content, round.kind).map((key, k) => ({ key, k })),
    keyOf: ({ key }) => key,
    used: game.usedZ,
    random: inputs.random,
  });
  if (drawn === null) return { game: { ...game, puz: { ...round, active: false, q: null } }, secret: null };

  const { k } = drawn.item;
  const { q, answer } = round.kind === "word" ? wordRiddle(content, k, inputs) : lineRiddle(content, k, inputs);
  return {
    game: { ...game, usedZ: drawn.used, puz: { ...round, n: round.n + 1, q } },
    secret: { rid: q.rid, a: answer },
  };
};

export const startPuzzles = (game: Game, content: Content, inputs: Inputs): Prepared => {
  const kind = isPuzzleKind(game.mode) ? game.mode : "word";
  const round: PuzzleRound = { kind, active: true, total: PUZZLES_PER_ROUND, n: 0, q: null };
  return nextPuzzle({ ...game, mode: kind, puz: round }, content, inputs);
};

const shownLetters = (word: string, indexes: number[]) =>
  Object.fromEntries(indexes.map(index => [String(index), Array.from(word)[index] ?? ""]));

export const showLetters = (game: Game, count: number, bank: Bank): Game => {
  const round = game.puz;
  if (round?.q?.kind !== "word") return game;

  const word = bank.words[round.q.k]?.word ?? "";
  const show = { ...round.q.show, ...shownLetters(word, round.q.ord.slice(0, count)) };
  return { ...game, puz: { ...round, q: { ...round.q, show } } };
};

const revealWord = (q: WordPuzzle, winner: Winner | null, bank: Bank): WordPuzzle => {
  const word = bank.words[q.k]?.word ?? "";
  return {
    ...q,
    done: true,
    winner: winner?.name ?? null,
    a: word,
    show: shownLetters(word, letterIndexes(word)),
    pts: winner === null ? 0 : wordPoints(lettersDue(q, winner.at)),
  };
};

const revealLine = (q: LinePuzzle, winner: Winner | null, right: string[], bank: Bank): LinePuzzle => ({
  ...q,
  done: true,
  winner: winner?.name ?? null,
  a: bank.lines[q.k]?.verse ?? "",
  right,
});

const pointsWon = (q: WordPuzzle | LinePuzzle): [name: string, points: number][] => {
  if (q.kind === "word") return q.winner === null ? [] : [[q.winner, q.pts ?? 0]];
  return (q.right ?? []).map((name, index) => [name, index === 0 ? FIRST_LINE_POINTS : LATER_LINE_POINTS]);
};

export interface Outcome {
  winner: Winner | null;
  right: string[];
}

export const revealPuzzle = (game: Game, { winner, right }: Outcome, bank: Bank, now: number): Game => {
  const round = game.puz;
  if (!round?.q || round.q.done) return game;

  const q = round.q.kind === "word" ? revealWord(round.q, winner, bank) : revealLine(round.q, winner, right, bank);
  const active = round.active && round.n < round.total;
  return {
    ...pointsWon(q).reduce((scored, [name, points]) => addPoints(scored, name, points), game),
    puz: { ...round, active, next: now + PUZZLE_REVEAL_PAUSE_MS, q },
  };
};

export const stopPuzzles = (game: Game): Game => {
  const round = game.puz;
  if (round === null) return game;
  return { ...game, puz: { ...round, active: false, q: round.q?.done === true ? round.q : null } };
};

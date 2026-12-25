import { lineBetween, wordBetween, type SearchView } from "#game/index.ts";

// what: where each word lies, read off the letters as a person would, for the hidden words they manage to see.
export const linesIn = ({ letters, words, size, mine }: SearchView, skill: number) => {
  const cells = [...letters.keys()];
  const lines = cells.flatMap(from => cells.map(to => ({ from, to })));
  return words
    .filter((_, place) => !mine.includes(place) && Math.random() < skill)
    .flatMap(
      word => lines.find(({ from, to }) => wordBetween(letters, [word], lineBetween(from, to, size)) === 0) ?? []
    );
};

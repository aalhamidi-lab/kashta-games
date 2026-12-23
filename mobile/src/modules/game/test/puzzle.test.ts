import { describe, expect, test } from "bun:test";

import type { Game, PuzzleKind, WordPuzzle } from "@/modules/game/game.types";
import { lettersDue, nextPuzzle, revealPuzzle, showLetters, startPuzzles, stopPuzzles } from "@/modules/game/puzzle";
import { contentOf, gameOf, inputsAt, NOW } from "@/modules/game/test/fixtures";

const VERSE = "الخيل والليل | والبيداء تعرفني";
const CONTENT = contentOf({
  words: [{ hint: "طائر", word: "أبو قرنين" }],
  lines: [{ verse: VERSE, poet: "المتنبي" }],
});

const started = (kind: PuzzleKind, content = CONTENT) =>
  startPuzzles(gameOf(["saad", "noura", "khalid"], { mode: kind }), content, inputsAt());

const wordIn = ({ puz }: Game): WordPuzzle => {
  if (puz?.q?.kind !== "word") throw new Error("no word on stage");
  return puz.q;
};

describe("guessing a word", () => {
  test("players get the shape of the word, never its letters", () => {
    const { game, secret } = started("word");
    const { shape, show, a } = wordIn(game);
    expect(shape).toEqual(["", "", "", " ", "", "", "", "", ""]);
    expect({ show, a }).toEqual({ show: {}, a: undefined });
    expect(secret).toMatchObject({ a: "أبو قرنين" });
  });

  test("a letter opens every six seconds, and a third of them stay hidden", () => {
    const word = wordIn(started("word").game);
    expect(lettersDue(word, NOW)).toBe(0);
    expect(lettersDue(word, word.go + 5999)).toBe(0);
    expect(lettersDue(word, word.go + 6000)).toBe(1);
    expect(lettersDue(word, word.go + 600_000)).toBe(5);
    expect(word.secs).toBe(48);
  });

  test("open letters land in their own places", () => {
    const { game } = started("word");
    const { ord } = wordIn(game);
    const shown = wordIn(showLetters(game, 2, CONTENT.bank)).show;
    const letters = Array.from("أبو قرنين");
    expect(Object.keys(shown)).toHaveLength(2);
    expect(ord.slice(0, 2).map(index => shown[index])).toEqual(ord.slice(0, 2).map(index => letters[index]));
  });

  test("the prize shrinks with every open letter, down to four", () => {
    const { game } = started("word");
    const { go } = wordIn(game);
    const prizeAt = (at: number) =>
      revealPuzzle(game, { winner: { name: "saad", at }, right: [] }, CONTENT.bank, at).scores;
    expect(prizeAt(go + 1000)).toEqual({ saad: 10 });
    expect(prizeAt(go + 13_000)).toEqual({ saad: 8 });

    const long = contentOf({ words: [{ hint: "كرم", word: "استقبال الضيوف" }] });
    const late = { winner: { name: "saad", at: NOW + 600_000 }, right: [] };
    expect(revealPuzzle(started("word", long).game, late, long.bank, NOW).scores).toEqual({ saad: 4 });
  });

  test("the reveal shows the whole word, and without a winner nobody earns", () => {
    const revealed = revealPuzzle(started("word").game, { winner: null, right: [] }, CONTENT.bank, NOW);
    expect(Object.values(wordIn(revealed).show).join("")).toBe("أبوقرنين");
    expect(revealed.hist).toEqual([]);
  });
});

describe("arranging a verse", () => {
  test("the words come out of order, and the server knows the right order", () => {
    const { game, secret } = started("line");
    const q = game.puz?.q;
    const words = q?.kind === "line" ? q.toks : [];
    expect(words.toSorted()).toEqual(["الخيل", "والليل", "والبيداء", "تعرفني"].toSorted());
    expect(secret).toMatchObject({ a: "الخيل والليل والبيداء تعرفني" });
    expect(q?.secs).toBe(41);
  });

  test("a shuffle that lands on the right order is done again", () => {
    const inOrder = [0.1, 0.2, 0.3, 0.4];
    const outOfOrder = [0.4, 0.3, 0.2, 0.1];
    const rolls = [0, ...inOrder, ...outOfOrder];
    const prepared = startPuzzles(
      gameOf(["saad"], { mode: "line" }),
      CONTENT,
      inputsAt(NOW, () => rolls.shift() ?? 0)
    );
    expect(prepared.game.puz?.q).toMatchObject({ toks: ["تعرفني", "والبيداء", "والليل", "الخيل"] });
  });

  test("the first to arrange it earns ten and the others who did earn five", () => {
    const outcome = { winner: { name: "noura", at: NOW }, right: ["noura", "saad"] };
    const revealed = revealPuzzle(started("line").game, outcome, CONTENT.bank, NOW);
    expect(revealed.scores).toEqual({ noura: 10, saad: 5 });
    expect(revealed.puz?.q).toMatchObject({ done: true, a: VERSE, right: ["noura", "saad"] });
    expect(revealPuzzle(revealed, outcome, CONTENT.bank, NOW)).toEqual(revealed);
  });
});

describe("the round", () => {
  const NOBODY = { winner: null, right: [] };

  test("it is five puzzles, then it ends by itself", () => {
    const afterPuzzle = (count: number): Game => {
      const game = count === 1 ? started("line").game : nextPuzzle(afterPuzzle(count - 1), CONTENT, inputsAt()).game;
      return revealPuzzle(game, NOBODY, CONTENT.bank, NOW);
    };
    expect(afterPuzzle(4).puz).toMatchObject({ active: true, n: 4 });
    expect(afterPuzzle(5).puz).toMatchObject({ active: false, n: 5 });
  });

  test("stopping it takes an open puzzle away and leaves a revealed one", () => {
    const { game } = started("line");
    expect(stopPuzzles(game).puz).toMatchObject({ active: false, q: null });
    expect(stopPuzzles(revealPuzzle(game, NOBODY, CONTENT.bank, NOW)).puz?.q).not.toBeNull();
  });
});

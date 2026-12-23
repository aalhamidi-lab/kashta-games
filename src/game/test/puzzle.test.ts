import { describe, expect, it } from "vitest";

import { mostLetters } from "#game/asks/word.ts";
import { LETTER_MS, PUZZLE_REVEAL_MS, SETTLE_MS } from "#game/index.ts";
import { isSameAnswer } from "#game/same-text.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const wordOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "word") throw new Error("no word on stage");
  return ask;
};

const lineOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "line") throw new Error("no line on stage");
  return ask;
};

const guess = (table: Table, name: string, text: string, at = table.now) =>
  table.act(name, { type: "guess", ask: askOn(table).id, text, at });

const rightOrder = ({ tiles, halves }: ReturnType<typeof lineOn>) => {
  const left = tiles.map((tile, place) => ({ tile, place }));
  return halves
    .join(" ")
    .split(" ")
    .map(word => {
      const found = left.findIndex(({ tile }) => tile === word);
      return left.splice(found, 1)[0]?.place ?? -1;
    });
};

const arrange = (table: Table, name: string, order: number[]) =>
  table.act(name, { type: "arrange", ask: askOn(table).id, order, at: table.now });

describe("guess the word", () => {
  it("shows a letter every six seconds and lowers the prize with each one", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "word");
    const { word } = wordOn(table);
    table.wait(LETTER_MS);
    expect(wordOn(table).shown).toBe(Math.min(1, mostLetters(word)));
    guess(table, "أ", word);
    table.wait(SETTLE_MS);
    expect(table.points()[0]).toBe(10 - Math.min(1, mostLetters(word)));
  });

  it("never shows the whole word before the end", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "word");
    const { word, endsAt } = wordOn(table);
    while (table.now < endsAt - 1000) table.wait(1000);
    const hidden = Array.from(word.replaceAll(" ", "")).length - wordOn(table).shown;
    expect(hidden).toBeGreaterThanOrEqual(2);
    table.wait(1000 + SETTLE_MS);
    expect(wordOn(table).isRevealed).toBe(true);
    table.wait(PUZZLE_REVEAL_MS);
    expect(wordOn(table).word).not.toBe(word);
  });

  it("gives three tries and ends when everyone used them", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "word");
    for (const text of ["غلط", "غلطين", "ثلاث"]) guess(table, "أ", text);
    expect(table.view("أ").stage).toMatchObject({ ask: { triesLeft: 0 } });
    expect(guess(table, "أ", wordOn(table).word)).toBe("alreadyAnswered");
    for (const text of ["غلط", "غلطين", "ثلاث"]) guess(table, "ب", text);
    expect(wordOn(table).isRevealed).toBe(true);
  });

  it("accepts the ways people spell the same word", () => {
    expect(isSameAnswer("كبسه", "كبسة")).toBe(true);
    expect(isSameAnswer("البرازيل", "برازيل")).toBe(true);
    expect(isSameAnswer("احمد", "أحمد")).toBe(true);
    expect(isSameAnswer("مدرّسة", "مدرسة")).toBe(true);
    expect(isSameAnswer("الم", "لم")).toBe(false);
    expect(isSameAnswer("", "")).toBe(false);
  });
});

describe("arrange the line", () => {
  it("gives ten to the first who is right and five to the rest", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "line");
    const order = rightOrder(lineOn(table));
    arrange(table, "أ", [...order].reverse());
    table.wait(500);
    arrange(table, "ب", order);
    table.wait(500);
    expect(lineOn(table).isRevealed).toBe(false);
    arrange(table, "ج", order);
    expect(lineOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([0, 10, 5]);
  });

  it("starts out of order, and refuses a tile used twice", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "line");
    const { tiles, halves } = lineOn(table);
    expect(tiles.join(" ")).not.toBe(halves.join(" "));
    arrange(
      table,
      "أ",
      tiles.map(() => 0)
    );
    expect(table.view("أ").stage).toMatchObject({ ask: { isMineRight: false, halves: null } });
  });
});

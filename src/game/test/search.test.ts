import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { ACROSS, DOWN, hideWords, lineBetween, SLANTED, SLANTED_BACK, wordBetween } from "#game/asks/search-grid.ts";
import { SETTLE_MS } from "#game/index.ts";
import { askOn, openRound, seededRandom, setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";

const searchOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "search") throw new Error("no letters on stage");
  return ask;
};

const seenBy = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "search") throw new Error("no letters in view");
  return stage.ask;
};

const trace = (table: Table, device: string, word: number, isBackwards = false) => {
  const { id, words } = searchOn(table);
  const cells = words[word]?.cells ?? [];
  const ends = { from: cells.at(0) ?? 0, to: cells.at(-1) ?? 0 };
  const line = isBackwards ? { from: ends.to, to: ends.from } : ends;
  return table.act(device, { type: "trace", ask: id, ...line, at: table.now });
};

const traceAll = (table: Table, device: string) => {
  for (const word of searchOn(table).words.keys()) trace(table, device, word);
};

describe("a square of letters", () => {
  it("holds every word of every topic once, whichever words are drawn", () => {
    const random = seededRandom(11);
    for (const { topic, words } of bundledBank.searches) {
      for (let from = 0; from + 7 <= words.length; from += 1) {
        const wanted = words.slice(from, from + 7);
        const steps = [ACROSS, DOWN, SLANTED, SLANTED_BACK];
        const grid = hideWords({ words: wanted, size: 8, steps }, random);
        expect(grid.words.map(({ word }) => word).sort(), topic).toEqual([...wanted].sort());
        for (const { word, cells } of grid.words) {
          expect(cells.map(cell => grid.letters[cell]).join("")).toBe(word);
          expect(lineBetween(cells.at(0) ?? 0, cells.at(-1) ?? 0, 8)).toEqual(cells);
        }
      }
    }
  });

  it("knows a straight line from a crooked one, and reads a word from either end", () => {
    expect(lineBetween(0, 3, 4)).toEqual([0, 1, 2, 3]);
    expect(lineBetween(3, 12, 4)).toEqual([3, 6, 9, 12]);
    expect(lineBetween(0, 6, 4)).toEqual([]);
    const letters = Array.from("قمرلبحرنتينسشجرة");
    expect(wordBetween(letters, ["بحر", "قمر"], [0, 1, 2])).toBe(1);
    expect(wordBetween(letters, ["بحر", "قمر"], [2, 1, 0])).toBe(1);
    expect(wordBetween(letters, ["بحر", "قمر"], [0, 1])).toBe(-1);
    expect(wordBetween(letters, ["بحر", "قمر"], [])).toBe(-1);
  });
});

describe("وين الكلمة؟", () => {
  it("gives two for each word, from either end of it, and five more to the first who has them all", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "search");
    const { words } = searchOn(table);
    expect(trace(table, "أ", 0, true)).toBeNull();
    expect(trace(table, "أ", 0), "the same word counts once").toBe("movedOn");
    traceAll(table, "ب");
    traceAll(table, "أ");
    expect(seenBy(table, HOST).scores).not.toBeNull();
    table.wait(searchOn(table).endsAt - table.now + SETTLE_MS);
    expect(table.points()).toEqual([words.length * 2, words.length * 2 + 5, 0]);
  });

  it("ends as soon as everyone has found everything", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "search");
    traceAll(table, "أ");
    expect(trace(table, "أ", 0)).toBe("alreadyAnswered");
    table.wait(SETTLE_MS);
    expect(searchOn(table).isRevealed).toBe(false);
    traceAll(table, "ب");
    table.wait(SETTLE_MS);
    expect(searchOn(table).isRevealed).toBe(true);
  });

  it("refuses a line that holds no word", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "search");
    const { id } = searchOn(table);
    expect(table.act("أ", { type: "trace", ask: id, from: 0, to: 0, at: table.now })).toBe("movedOn");
    expect(searchOn(table).found).toEqual({});
  });

  it("tells a phone where a word lies only once it has found it, until the end", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "search");
    trace(table, "أ", 1);
    const spots = searchOn(table).words.map(({ cells }) => cells);
    expect(seenBy(table, "أ").spots).toEqual(spots.map((cells, place) => (place === 1 ? cells : null)));
    expect(seenBy(table, "ب").spots.every(spot => spot === null)).toBe(true);
    expect(seenBy(table, "ب").scores).toBeNull();
    table.wait(searchOn(table).endsAt - table.now + SETTLE_MS);
    expect(seenBy(table, "ب").spots).toEqual(spots);
  });

  it("goes around on one phone, with the points for whoever holds it", () => {
    const table = setTable();
    for (const name of ["جدي", "ريان"]) table.host({ type: "seat", name });
    openRound(table, "search");
    const { player } = searchOn(table);
    traceAll(table, HOST);
    table.wait(SETTLE_MS);
    expect(searchOn(table).isRevealed).toBe(true);
    expect(searchOn(table).awards).toEqual([{ person: player, points: searchOn(table).words.length * 2 + 5 }]);
  });
});

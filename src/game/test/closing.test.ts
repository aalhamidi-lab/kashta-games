import { describe, expect, it } from "vitest";

import type { ClosingView, Segment } from "#game/index.ts";
import { openRound, setTable, turnOn, type Table } from "#game/test/table.ts";

const HOUR = 3_600_000;

const eveningOn = ({ game: { stage } }: Table) => {
  if (stage?.kind !== "closing") throw new Error("no closing on stage");
  return stage.id;
};

const seenBy = (table: Table, device: string): ClosingView => {
  const { stage } = table.view(device);
  if (stage?.kind !== "closing") throw new Error("no closing in view");
  return stage;
};

const close = (table: Table) => table.host({ type: "segment", segment: "closing" });

const mark = (table: Table, device: string, score: number, best: Segment | null = null) =>
  table.act(device, { type: "review", evening: eveningOn(table), score, best });

const playOne = (table: Table, segment: "quiz" | "balloons" | "word") => {
  openRound(table, segment);
  while (table.untilNext());
};

const closedTable = (...names: string[]) => {
  const table = setTable({ settings: { quizCount: 1 } });
  table.join(...names);
  playOne(table, "quiz");
  playOne(table, "word");
  close(table);
  return table;
};

describe("the closing of an evening", () => {
  it("shows the average once every phone has rated, and not before", () => {
    const table = closedTable("أ", "ب", "ج");
    mark(table, "أ", 9, "quiz");
    mark(table, "ب", 8, "quiz");
    const hidden = { isRevealed: false, average: null, favourites: [], count: 2 };
    for (const device of ["host-phone", "أ", "ج", "stranger"]) expect(seenBy(table, device)).toMatchObject(hidden);
    expect(seenBy(table, "ج")).toMatchObject({ mine: null, canRate: true });
    expect(seenBy(table, "أ")).toMatchObject({ mine: { score: 9, best: "quiz" } });
    expect(seenBy(table, "ج").waiting).toHaveLength(1);

    mark(table, "ج", 6, "word");
    expect(seenBy(table, "ج")).toMatchObject({ isRevealed: true, average: 7.7, favourites: ["quiz"], waiting: [] });
  });

  it("lets the host show the average earlier, as soon as there is a mark", () => {
    const table = closedTable("أ", "ب");
    const show = () => table.host({ type: "showMarks", evening: eveningOn(table) });
    expect(show()).toBe("movedOn");
    mark(table, "أ", 10);
    expect(show()).toBeNull();
    expect(seenBy(table, "ب")).toMatchObject({ isRevealed: true, average: 10 });
  });

  it("counts a mark that is changed or comes late, once for each phone", () => {
    const table = closedTable("أ", "ب");
    mark(table, "أ", 4);
    mark(table, "أ", 8);
    table.host({ type: "showMarks", evening: eveningOn(table) });
    mark(table, "ب", 10);
    expect(seenBy(table, "أ")).toMatchObject({ count: 2, average: 9 });
  });

  it("asks a host who does not play, and does not keep the others waiting for them", () => {
    const table = closedTable("أ", "ب");
    expect(seenBy(table, "host-phone")).toMatchObject({ canRate: true });
    mark(table, "أ", 10);
    mark(table, "ب", 10);
    expect(seenBy(table, "أ").average).toBe(10);
    expect(mark(table, "host-phone", 7)).toBeNull();
    expect(seenBy(table, "أ").average).toBe(9);
  });

  it("does not ask whoever only watches, nor wait for whoever has left", () => {
    const table = closedTable("أ", "ب");
    expect(seenBy(table, "stranger").canRate).toBe(false);
    expect(mark(table, "stranger", 1)).toBe("notSeated");
    mark(table, "أ", 8);
    expect(seenBy(table, "أ").isRevealed).toBe(false);
    table.drop("ب");
    expect(seenBy(table, "أ")).toMatchObject({ isRevealed: true, average: 8 });
  });

  it("takes one mark for the whole table when the only phone is the host's", () => {
    const table = setTable();
    for (const name of ["سعد", "نورة"]) table.host({ type: "seat", name });
    close(table);
    mark(table, "host-phone", 9);
    expect(seenBy(table, "host-phone")).toMatchObject({ isRevealed: true, average: 9 });
  });

  it("offers only what was played this evening, and takes no other for the best", () => {
    const table = setTable({ settings: { quizCount: 1 } });
    table.join("أ", "ب");
    playOne(table, "word");
    table.wait(20 * HOUR);
    playOne(table, "quiz");
    table.host({ type: "segment", segment: "talk" });
    table.host({ type: "draw", after: null });
    close(table);
    expect(seenBy(table, "أ").played).toEqual(["quiz"]);
    mark(table, "أ", 9, "word");
    expect(seenBy(table, "أ").mine).toEqual({ score: 9, best: null });

    table.host({ type: "segment", segment: "talk" });
    table.host({ type: "draw", after: null });
    table.host({ type: "begin", turn: turnOn(table).id });
    close(table);
    expect(seenBy(table, "أ").played).toEqual(["quiz", "talk"]);
  });

  it("does not ask again when the table plays on and closes the same evening once more", () => {
    const table = closedTable("أ", "ب");
    const evening = eveningOn(table);
    mark(table, "أ", 9);
    playOne(table, "quiz");
    close(table);
    expect(eveningOn(table)).toBe(evening);
    expect(seenBy(table, "أ")).toMatchObject({ isRevealed: false, mine: { score: 9 } });
    mark(table, "ب", 9);
    playOne(table, "quiz");
    close(table);
    table.settle();
    expect(seenBy(table, "أ")).toMatchObject({ isRevealed: true, average: 9 });
  });

  it("asks anew on another evening, and in a new game", () => {
    const table = closedTable("أ", "ب");
    const first = eveningOn(table);
    mark(table, "أ", 9);
    table.host({ type: "segment", segment: "idle" });
    table.wait(7 * 24 * HOUR);
    close(table);
    expect(eveningOn(table)).not.toBe(first);
    expect(seenBy(table, "أ")).toMatchObject({ mine: null, count: 0, played: [] });
    mark(table, "أ", 3);
    table.host({ type: "newGame" });
    table.join("أ");
    close(table);
    expect(seenBy(table, "أ")).toMatchObject({ mine: null, count: 0 });
  });

  it("refuses to close an evening without anybody, and a mark for one that is over", () => {
    const table = setTable();
    expect(close(table)).toBe("noPlayers");
    table.join("أ");
    close(table);
    const evening = eveningOn(table);
    table.host({ type: "segment", segment: "quiz" });
    expect(table.act("أ", { type: "review", evening, score: 9, best: null })).toBe("movedOn");
  });

  it("never tells one phone what another one gave", () => {
    const table = closedTable("أ", "ب", "ج");
    mark(table, "أ", 1, "word");
    const before = JSON.stringify(seenBy(table, "ب"));
    mark(table, "أ", 10, "quiz");
    expect(JSON.stringify(seenBy(table, "ب"))).toBe(before);
    expect(before).not.toMatch(/"marks"|"score"/);
  });
});

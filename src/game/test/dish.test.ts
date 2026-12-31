import { describe, expect, it } from "vitest";

import { COOK_SECONDS, keyFor, MOST_PINCHES, SETTLE_MS, TASTE_MS } from "#game/index.ts";
import { cookOn, cookPicks, dishOn, lettersLeft } from "#game/test/dish.ts";
import { openRound, setTable, type Table } from "#game/test/table.ts";

const cooking = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  openRound(table, "dish");
  return table;
};

const pointsOf = (table: Table) => Object.fromEntries(table.game.people.map(({ name, points }) => [name, points]));

const cookToTheEnd = (table: Table) => {
  const cooks: string[] = [];
  while (lettersLeft(table, true).length > 0) {
    cooks.push(cookOn(table));
    expect(cookPicks(table, true)).toBeNull();
  }
  return cooks;
};

describe("a dish", () => {
  it("starts with a third of the letters open or a little more, which nobody has points for", () => {
    const table = cooking("أ", "ب", "ج");
    const { given } = dishOn(table);
    const hidden = lettersLeft(table, true).length;
    expect(given.length).toBe(Math.ceil((given.length + hidden) / 3));
    const { stage } = table.view("أ");
    const cells = stage?.kind === "round" && stage.ask.kind === "dish" ? stage.ask.cells : [];
    const open = cells.flatMap(cell => (cell === null ? [] : (keyFor(cell) ?? [])));
    expect(new Set(open)).toEqual(new Set(given));
    expect(
      table.act(cookOn(table), { type: "letter", ask: dishOn(table).id, letter: given[0] ?? "", at: table.now })
    ).toBe("alreadyAnswered");
    expect(Object.values(pointsOf(table))).toEqual([0, 0, 0]);
  });

  it("opens every place of a right letter, and salts nothing", () => {
    const table = cooking("أ", "ب", "ج");
    cookPicks(table, true);
    const { stage } = table.view("أ");
    expect(stage).toMatchObject({ ask: { pinches: 0, isCooked: false, isRevealed: false } });
    const cells = stage?.kind === "round" && stage.ask.kind === "dish" ? stage.ask.cells : [];
    expect(cells.some(cell => cell !== null && cell !== " ")).toBe(true);
    expect(cells).toContain(null);
  });

  it("pays two for a letter and five more for the last one", () => {
    const table = cooking("أ", "ب", "ج");
    const cooks = cookToTheEnd(table);
    table.wait(SETTLE_MS);
    expect(dishOn(table).isRevealed).toBe(true);
    const last = cooks.at(-1);
    const expected = Object.fromEntries(
      ["أ", "ب", "ج"].map(name => [name, cooks.filter(cook => cook === name).length * 2 + (name === last ? 5 : 0)])
    );
    expect(pointsOf(table)).toEqual(expected);
  });

  it("is spoiled by seven pinches: letters keep their points, and nobody takes the five", () => {
    const table = cooking("أ", "ب", "ج");
    const finder = cookOn(table);
    cookPicks(table, true);
    for (let pinch = 0; pinch < MOST_PINCHES; pinch += 1) expect(cookPicks(table, false)).toBeNull();
    table.wait(SETTLE_MS);
    const { word } = dishOn(table);
    expect(table.view("أ").stage).toMatchObject({
      ask: { isRevealed: true, isCooked: false, pinches: MOST_PINCHES, cells: Array.from(word) },
    });
    const total = Object.values(pointsOf(table)).reduce((sum, points) => sum + points, 0);
    expect([pointsOf(table)[finder], total]).toEqual([2, 2]);
  });

  it("salts for whoever says nothing in time, and goes on by itself", () => {
    const table = cooking("أ", "ب", "ج");
    const first = cookOn(table);
    const { next } = dishOn(table);
    table.wait(COOK_SECONDS * 1000 + SETTLE_MS);
    expect(dishOn(table).tries).toMatchObject([{ letter: null, isRight: false }]);
    expect(cookOn(table)).not.toBe(first);
    expect(dishOn(table).cook).toBe(next);
  });

  it("takes a letter only from whoever has the turn, once each, and not before the last one was seen", () => {
    const table = cooking("أ", "ب", "ج");
    const other = ["أ", "ب", "ج"].find(name => name !== cookOn(table)) ?? "";
    expect(cookPicks(table, true, other)).toBe("notYourTurn");
    expect(cookPicks(table, true, "host-phone")).toBe("notYourTurn");
    const [letter = ""] = lettersLeft(table, true);
    cookPicks(table, true);
    const pick = () => table.act(cookOn(table), { type: "letter", ask: dishOn(table).id, letter, at: table.now });
    expect(pick()).toBe("tooEarly");
    table.wait(TASTE_MS);
    expect(pick()).toBe("alreadyAnswered");
  });

  it("counts a letter pressed in the last moment that arrives after it", () => {
    const table = cooking("أ", "ب");
    const { id, endsAt } = dishOn(table);
    const [letter = ""] = lettersLeft(table, true);
    table.wait(endsAt + SETTLE_MS - 100 - table.now);
    expect(table.act(cookOn(table), { type: "letter", ask: id, letter, at: endsAt - 50 })).toBeNull();
    expect(dishOn(table).tries).toMatchObject([{ letter, isRight: true }]);
  });

  it("lets the host press for whoever has no phone here", () => {
    const table = setTable();
    table.host({ type: "seat", name: "جدتي" });
    table.join("أ");
    openRound(table, "dish");
    if (cookOn(table) !== "جدتي") cookPicks(table, true);
    expect(cookOn(table)).toBe("جدتي");
    expect(cookPicks(table, true, "أ")).toBe("notYourTurn");
    expect(cookPicks(table, true, "host-phone")).toBeNull();
  });
});

describe("whose turn it is to pick a letter", () => {
  it("gives everyone one letter before anyone gets another, through all the words of a round", () => {
    const table = cooking("أ", "ب", "ج", "د");
    const cooks: string[] = [];
    while (table.game.stage?.kind === "round" && !table.game.stage.isOver) {
      cooks.push(...cookToTheEnd(table));
      table.wait(SETTLE_MS + 8000);
    }
    expect(cooks.length).toBeGreaterThan(8);
    const laps = Array.from({ length: Math.floor(cooks.length / 4) }, (_, lap) => cooks.slice(lap * 4, lap * 4 + 4));
    for (const lap of laps) expect(new Set(lap).size).toBe(4);
    for (const [place, cook] of cooks.entries()) expect(cook).not.toBe(cooks[place - 1]);
    expect(new Set(laps.map(lap => lap.join(" "))).size).toBeGreaterThan(1);
  });

  it("says who is next, and keeps to it", () => {
    const table = cooking("أ", "ب", "ج");
    for (const isRight of [true, false, false]) {
      const { next } = dishOn(table);
      cookPicks(table, isRight);
      expect(dishOn(table).cook).toBe(next);
    }
  });

  it("goes past whoever left on their turn without salting", () => {
    const table = cooking("أ", "ب", "ج");
    const cook = cookOn(table);
    table.act(cook, { type: "leave" });
    expect(cookOn(table)).not.toBe(cook);
    expect(dishOn(table).tries).toEqual([]);
  });

  it("does not ask whoever closed their phone, and does not give them all they missed in a row", () => {
    const table = cooking("أ", "ب", "ج");
    const away = "ج";
    if (cookOn(table) === away) cookPicks(table, false);
    table.drop(away);
    const turnsFor = (count: number) =>
      Array.from({ length: count }, () => {
        cookPicks(table, false);
        return cookOn(table);
      });
    expect(turnsFor(3)).not.toContain(away);
    table.present.add(away);
    const after = turnsFor(3);
    expect(after).toContain(away);
    expect(after.filter(name => name === away).length).toBeLessThan(3);
  });

  it("asks somebody alone every time", () => {
    const table = cooking("أ");
    cookPicks(table, true);
    expect(dishOn(table)).toMatchObject({ next: null });
    expect(cookPicks(table, true)).toBeNull();
  });

  it("does not start with nobody at the table", () => {
    const table = setTable();
    table.host({ type: "segment", segment: "dish" });
    expect(table.host({ type: "startRound" })).toBe("noPlayers");
  });
});

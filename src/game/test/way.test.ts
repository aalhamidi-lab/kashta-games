import { describe, expect, it } from "vitest";

import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";

const way = (table: Table, isOnePhone: boolean) => table.host({ type: "way", isOnePhone });
const namesAt = (table: Table) => table.game.people.filter(({ isGone }) => !isGone).map(({ name }) => name);

describe("everyone with a phone, or everyone around one", () => {
  it("takes names where there is one phone, and phones where everyone has one, and never both", () => {
    const table = setTable();
    expect(table.host({ type: "seat", name: "جدتي" })).toBe("ownPhones");
    table.join("أ");
    expect(way(table, true)).toBeNull();
    expect(table.host({ type: "seat", name: "جدتي" })).toBeNull();
    expect(table.act("ب", { type: "join", name: "ب", isReturning: false })).toBe("onePhone");
    expect(table.view(HOST).people.map(({ hasPhone }) => hasPhone)).toEqual([false, false]);
    expect(table.view("أ")).toMatchObject({ isOnePhone: true, me: null });
  });

  it("gives everyone back what they had when the host only tried the other way", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "award", person: table.game.people[0]?.id ?? "" });
    way(table, true);
    table.seat("جدتي");
    way(table, false);
    expect(namesAt(table)).toEqual(["أ", "ب"]);
    expect(table.view("أ").me).toBe(table.game.people[0]?.id);
    way(table, true);
    expect(namesAt(table)).toEqual(["أ", "ب", "جدتي"]);
    expect(table.points()).toEqual([10, 0, 0]);
  });

  it("finds the points of a name that comes in with a phone, and never seats the name twice", () => {
    const table = setTable();
    table.seat("جدتي", "سعد");
    table.host({ type: "award", person: table.game.people[0]?.id ?? "" });
    way(table, false);
    expect(table.act("her-phone", { type: "join", name: "جدتي", isReturning: false })).toBeNull();
    expect(table.view("her-phone").me).toBe(table.game.people[0]?.id);
    way(table, true);
    expect(namesAt(table)).toEqual(["جدتي", "سعد"]);
    expect(table.points()).toEqual([10, 0]);
  });

  it("is chosen by the host, and not in the middle of a segment", () => {
    const table = setTable();
    table.join("أ", "ب");
    expect(table.act("أ", { type: "way", isOnePhone: true })).toBe("notHost");
    openRound(table, "quiz");
    expect(way(table, true)).toBe("movedOn");
    table.host({ type: "stopRound", round: table.game.stage?.id ?? "" });
    expect(way(table, true)).toBeNull();
  });

  it("stays for the next game at the same table", () => {
    const table = setTable();
    way(table, true);
    table.host({ type: "newGame" });
    expect(table.game.isOnePhone).toBe(true);
  });

  it("does not end when the phone of the host does, for whoever has the page open may take over", () => {
    const table = setTable();
    table.join("أ");
    table.seat("جدتي");
    openRound(table, "quiz");
    expect(table.act("أ", { type: "takeOver" })).not.toBeNull();
    table.drop(HOST);
    table.isHostAway = true;
    expect(table.act("أ", { type: "takeOver" })).toBeNull();
    expect(table.act("أ", { type: "reveal", ask: askOn(table).id })).toBeNull();
  });
});

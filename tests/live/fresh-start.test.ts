import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { startFresh } from "#server/fresh-start.ts";
import { TABLES } from "#server/schema.sql.ts";

const FULL = `
  INSERT INTO days VALUES ('2026-12-20', 'games', 4), ('2026-12-20', 'players', 9), ('2026-12-20', 'visitors', 7);
  INSERT INTO rooms VALUES ('ABC23', 2, 1);
  INSERT INTO edits VALUES ('t-mine1', 'topics', '{}');
  INSERT INTO images VALUES ('i-mine1', 'image/png', x'00', 1);
  INSERT INTO reviews VALUES ('r1', 'e1', '2026-12-20', 9, NULL, '[]', 1, NULL, '');
`;

const newSite = () => {
  const database = new DatabaseSync(":memory:");
  database.exec(TABLES + FULL);
  const kept = new Map<string, unknown>([["settings", "mine"]]);
  const kv = {
    get: (name: string) => kept.get(name),
    put: (name: string, value: string) => void kept.set(name, value),
  };
  const countOf = (table: string) => database.prepare(`SELECT * FROM ${table}`).all().length;
  return { database, kept, countOf, storage: { kv, sql: database } };
};

describe("the empty start that the owner asked for", () => {
  it("forgets the games and the players, and leaves everything else", () => {
    const { countOf, kept, database, storage } = newSite();
    startFresh(storage);
    expect(countOf("rooms")).toBe(0);
    expect(database.prepare("SELECT what FROM days").all()).toMatchObject([{ what: "visitors" }]);
    expect(["edits", "images", "reviews"].map(countOf)).toEqual([1, 1, 1]);
    expect(kept.get("settings")).toBe("mine");
  });

  it("happens only once", () => {
    const { database, countOf, storage } = newSite();
    startFresh(storage);
    database.exec("INSERT INTO days VALUES ('2026-12-27', 'games', 3)");
    startFresh(storage);
    expect(countOf("days")).toBe(2);
  });
});

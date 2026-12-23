import { describe, expect, it } from "vitest";

import { SETTLE_MS } from "#game/index.ts";
import { setTable, turnOn, type Table } from "#game/test/table.ts";

const drawIn = (table: Table, segment: "talk" | "story" | "wisdom" | "kind") => {
  table.host({ type: "segment", segment });
  table.host({ type: "draw", after: null });
  return turnOn(table).id;
};

describe("a turn to talk", () => {
  it("runs from the draw to the rating, and the average goes to the speaker", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const turn = drawIn(table, "story");
    expect(table.act("ب", { type: "begin", turn })).toBe("notYourTurn");
    expect(table.act("أ", { type: "begin", turn })).toBeNull();
    expect(turnOn(table).endsAt).toBe(table.now + 60_000);
    expect(table.act("أ", { type: "finish", turn })).toBeNull();
    expect(table.act("أ", { type: "rate", turn, value: 10 })).toBe("notYourTurn");
    table.act("ب", { type: "rate", turn, value: 7 });
    table.act("ب", { type: "rate", turn, value: 8 });
    expect(turnOn(table).phase).toBe("rating");
    table.act("ج", { type: "rate", turn, value: 7 });
    expect(turnOn(table)).toMatchObject({ phase: "done", average: 7.5 });
    expect(table.points()).toEqual([7.5, 0, 0]);
  });

  it("moves on by itself when nobody presses anything", () => {
    const table = setTable();
    table.join("أ", "ب");
    const turn = drawIn(table, "wisdom");
    table.host({ type: "begin", turn });
    table.wait(60_000);
    expect(turnOn(table).phase).toBe("rating");
    table.wait(10_000 + SETTLE_MS);
    expect(turnOn(table)).toMatchObject({ phase: "done", average: null });
    expect(table.points()).toEqual([0, 0]);
  });

  it("does not wait for a phone that went away", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const turn = drawIn(table, "talk");
    table.host({ type: "begin", turn });
    table.host({ type: "finish", turn });
    table.act("ب", { type: "rate", turn, value: 9 });
    table.drop("ج");
    expect(turnOn(table)).toMatchObject({ phase: "done", average: 9 });
  });

  it("lets the host enter an agreed rating when there are no phones to rate from", () => {
    const table = setTable();
    table.host({ type: "seat", name: "أمي" });
    table.host({ type: "seat", name: "أبوي" });
    const turn = drawIn(table, "talk");
    table.host({ type: "begin", turn });
    table.host({ type: "finish", turn });
    expect(turnOn(table).endsAt).toBeNull();
    table.host({ type: "judge", turn, value: 9 });
    expect(table.points()).toEqual([9, 0]);
  });

  it("names a friend in the kind-word segment and gives no points", () => {
    const table = setTable();
    table.join("أ");
    table.host({ type: "segment", segment: "kind" });
    expect(table.host({ type: "draw", after: null })).toBe("needsTwoPlayers");
    table.join("ب");
    const turn = drawIn(table, "kind");
    expect(turnOn(table).topic).toEqual({ kind: "friend", person: table.game.people[1]?.id });
    table.host({ type: "begin", turn });
    table.host({ type: "finish", turn });
    expect(turnOn(table)).toMatchObject({ phase: "done", average: null });
  });

  it("changes the topic only before the talk starts, and never skips a turn on a double tap", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const turn = drawIn(table, "story");
    const { topic } = turnOn(table);
    table.host({ type: "changeTopic", turn });
    expect(turnOn(table).topic).not.toEqual(topic);
    expect(table.host({ type: "draw", after: null })).toBe("movedOn");
    table.host({ type: "begin", turn });
    expect(table.host({ type: "changeTopic", turn })).toBe("movedOn");
    expect(table.host({ type: "draw", after: turn })).toBe("movedOn");
  });

  it("clears the stage when the speaker leaves in the middle", () => {
    const table = setTable();
    table.join("أ", "ب");
    drawIn(table, "talk");
    table.act("أ", { type: "leave" });
    expect(table.game.stage).toBeNull();
  });

  it("needs players", () => {
    const table = setTable();
    table.host({ type: "segment", segment: "talk" });
    expect(table.host({ type: "draw", after: null })).toBe("noPlayers");
  });
});

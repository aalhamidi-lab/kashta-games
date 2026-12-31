import { describe, expect, it } from "vitest";

import { SETTLE_MS } from "#game/index.ts";
import { setTable, turnOn, type Table } from "#game/test/table.ts";

const drawIn = (table: Table, segment: "talk" | "story" | "wisdom" | "kind") => {
  table.host({ type: "segment", segment });
  table.host({ type: "draw", after: null });
  return turnOn(table).id;
};

// why: chance decides who is up, and every phone here is called by the name of its person.
const rolesOn = (table: Table) => {
  const { speaker: up } = turnOn(table);
  const speaker = table.game.people.find(({ id }) => id === up)?.name ?? "";
  const [rater = "", other = ""] = table.game.people.map(({ name }) => name).filter(name => name !== speaker);
  return { speaker, rater, other };
};

describe("a turn to talk", () => {
  it("runs from the draw to the rating, and the mark in the middle goes to the speaker", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const turn = drawIn(table, "story");
    const { speaker, rater, other } = rolesOn(table);
    expect(table.act(rater, { type: "begin", turn })).toBe("notYourTurn");
    expect(table.act(speaker, { type: "begin", turn })).toBeNull();
    expect(turnOn(table).endsAt).toBe(table.now + 60_000);
    expect(table.act(speaker, { type: "finish", turn })).toBeNull();
    expect(table.act(speaker, { type: "rate", turn, value: 10 })).toBe("notYourTurn");
    table.act(rater, { type: "rate", turn, value: 7 });
    table.act(rater, { type: "rate", turn, value: 8 });
    expect(turnOn(table).phase).toBe("rating");
    table.act(other, { type: "rate", turn, value: 7 });
    expect(turnOn(table)).toMatchObject({ phase: "done", score: 7.5 });
    expect(table.game.ledger).toMatchObject([{ person: turnOn(table).speaker, points: 7.5 }]);
  });

  it.each([
    [[9, 8, 1], 8],
    [[10, 10, 6, 6, 6], 6],
    [[2, 9, 8, 7], 7.5],
    [[4], 4],
  ])("gives the mark in the middle of %j, so one far from the others does nothing", (values, score) => {
    const table = setTable();
    const names = ["أ", "ب", "ج", "د", "هـ", "و"].slice(0, values.length + 1);
    table.join(...names);
    const turn = drawIn(table, "talk");
    const { speaker } = rolesOn(table);
    table.host({ type: "begin", turn });
    table.host({ type: "finish", turn });
    const raters = names.filter(name => name !== speaker);
    for (const [place, value] of values.entries()) table.act(raters[place] ?? "", { type: "rate", turn, value });
    expect(turnOn(table)).toMatchObject({ phase: "done", score });
  });

  it("moves on by itself when nobody presses anything", () => {
    const table = setTable();
    table.join("أ", "ب");
    const turn = drawIn(table, "wisdom");
    table.host({ type: "begin", turn });
    table.wait(60_000);
    expect(turnOn(table).phase).toBe("rating");
    table.wait(10_000 + SETTLE_MS);
    expect(turnOn(table)).toMatchObject({ phase: "done", score: null });
    expect(table.points()).toEqual([0, 0]);
  });

  it("does not wait for a phone that went away", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const turn = drawIn(table, "talk");
    const { rater, other } = rolesOn(table);
    table.host({ type: "begin", turn });
    table.host({ type: "finish", turn });
    table.act(rater, { type: "rate", turn, value: 9 });
    table.drop(other);
    expect(turnOn(table)).toMatchObject({ phase: "done", score: 9 });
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
    expect(table.earned(turnOn(table).speaker)).toBe(9);
  });

  it("names a friend in the kind-word segment and gives no points", () => {
    const table = setTable();
    table.join("أ");
    table.host({ type: "segment", segment: "kind" });
    expect(table.host({ type: "draw", after: null })).toBe("needsTwoPlayers");
    table.join("ب");
    const turn = drawIn(table, "kind");
    const friend = table.game.people.find(({ id }) => id !== turnOn(table).speaker);
    expect(turnOn(table).topic).toEqual({ kind: "friend", person: friend?.id });
    table.host({ type: "begin", turn });
    table.host({ type: "finish", turn });
    expect(turnOn(table)).toMatchObject({ phase: "done", score: null });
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
    table.act(rolesOn(table).speaker, { type: "leave" });
    expect(table.game.stage).toBeNull();
  });

  it("needs players", () => {
    const table = setTable();
    table.host({ type: "segment", segment: "talk" });
    expect(table.host({ type: "draw", after: null })).toBe("noPlayers");
  });
});

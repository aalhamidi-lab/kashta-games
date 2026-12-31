import { describe, expect, it } from "vitest";

import { TRAVEL_MS } from "#game/index.ts";
import { askOn, openRound, setTable, turnOn, type Table } from "#game/test/table.ts";
import { nasheedPlan } from "#web/room/nasheed-plan.ts";

const planOn = (table: Table) => nasheedPlan(table.view("أ"));
const waitOn = (table: Table) => planOn(table)?.wait ?? null;

const talkOnce = (table: Table, after: string | null) => {
  table.host({ type: "draw", after });
  const { id } = turnOn(table);
  table.host({ type: "begin", turn: id });
  table.host({ type: "finish", turn: id });
  const heard = waitOn(table);
  for (const name of ["أ", "ب"]) table.act(name, { type: "rate", turn: id, value: 8 });
  table.settle();
  return { id, heard };
};

describe("when the nasheed plays", () => {
  it("fills the lobby, the break and the page on how to play at once, and leaves the segments in peace", () => {
    const table = setTable();
    table.join("أ", "ب");
    expect(waitOn(table)).toBe(0);
    table.host({ type: "segment", segment: "quiz" });
    expect(waitOn(table), "everyone reads how it is played").toBe(0);
    table.host({ type: "startRound" });
    expect(waitOn(table)).toBeNull();
    table.host({ type: "segment", segment: "idle" });
    expect(waitOn(table)).toBe(0);
  });

  it("waits for the applause when a round is over, and not after each of its questions", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "fast");
    table.host({ type: "reveal", ask: askOn(table).id });
    table.wait(TRAVEL_MS);
    expect(askOn(table).isRevealed).toBe(true);
    expect(waitOn(table)).toBeNull();
    table.host({ type: "stopRound", round: table.game.stage?.id ?? "" });
    expect(waitOn(table)).toBeGreaterThan(1000);
    table.host({ type: "startRound" });
    expect(waitOn(table)).toBeNull();
  });

  it("takes a deck to talk about as over when everyone has had a turn", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "talk" });
    const first = talkOnce(table, null);
    expect(waitOn(table), "one of the two has not talked yet").toBeNull();
    const last = talkOnce(table, first.id);
    expect([first.heard, last.heard], "the others are still rating").toEqual([null, null]);
    expect(waitOn(table)).toBeGreaterThan(1000);
    table.host({ type: "draw", after: last.id });
    expect(waitOn(table)).toBeNull();
  });

  it("goes on quietly while they play with the hand, only where the host asked for it", () => {
    const table = setTable();
    table.join("أ", "ب");
    const playing = (segment: "balloons" | "whack" | "globe" | "verse" | "quiz") => {
      openRound(table, segment);
      const plan = planOn(table);
      table.host({ type: "segment", segment: "idle" });
      return plan;
    };
    expect(playing("balloons")).toBeNull();
    table.host({ type: "settings", patch: { hasNasheedInPlay: true } });
    expect(planOn(table)).toEqual({ wait: 0, isLow: false });
    for (const segment of ["balloons", "whack", "globe"] as const)
      expect(playing(segment)).toEqual({ wait: 0, isLow: true });
    for (const segment of ["verse", "quiz"] as const) expect(playing(segment)).toBeNull();
  });
});

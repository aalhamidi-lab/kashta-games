import { describe, expect, it } from "vitest";

import { askOn, openRound, setTable, turnOn, type Table } from "#game/test/table.ts";
import { nasheedWait } from "#web/room/nasheed-wait.ts";

const waitOn = (table: Table) => nasheedWait(table.view("أ"));

const talkOnce = (table: Table, after: string | null) => {
  table.host({ type: "draw", after });
  const { id } = turnOn(table);
  table.host({ type: "begin", turn: id });
  table.host({ type: "finish", turn: id });
  const heard = waitOn(table);
  table.host({ type: "judge", turn: id, value: 8 });
  return { id, heard };
};

describe("when the nasheed plays", () => {
  it("fills the lobby and the break at once, and leaves the segments in peace", () => {
    const table = setTable();
    table.join("أ", "ب");
    expect(waitOn(table)).toBe(0);
    table.host({ type: "segment", segment: "quiz" });
    expect(waitOn(table), "everyone reads how it is played").toBeNull();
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
    table.wait(1000);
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
});

import { describe, expect, it } from "vitest";

import { PLAYABLE, withRemoved, type Segment } from "#game/index.ts";

import { askOn, openRound, setTable } from "./table.ts";

describe("a segment that the owner took out", () => {
  it("cannot be chosen, and the rest can", () => {
    const table = setTable({ removed: ["story", "line"] });
    table.join("أ", "ب");
    expect(table.host({ type: "segment", segment: "story" })).toBe("segmentRemoved");
    expect(table.game.segment).toBe("idle");
    expect(table.host({ type: "segment", segment: "quiz" })).toBeNull();
    expect(table.host({ type: "segment", segment: "idle" })).toBeNull();
  });

  it("goes on where it is already being played, until the host leaves it", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "line");
    table.bank.removed.push("line");
    expect(table.host({ type: "reveal", ask: askOn(table).id })).toBeNull();
    table.wait(20_000);
    expect(askOn(table).kind).toBe("line");
    table.host({ type: "segment", segment: "quiz" });
    expect(table.host({ type: "segment", segment: "line" })).toBe("segmentRemoved");
  });

  it("is never the last one there is", () => {
    const allBut = (segment: Segment) => PLAYABLE.filter(name => name !== segment);
    expect(withRemoved(allBut("quiz"), "quiz")).toBeNull();
    expect(withRemoved([], "quiz")).toEqual(["quiz"]);
    expect(withRemoved(["story"], "story")).toEqual(["story"]);
  });

  it("is named to everyone, so nobody asks for what the owner has taken out", () => {
    const table = setTable({ removed: ["poll"] });
    table.join("أ");
    expect(table.view("host-phone").removed).toEqual(["poll"]);
    expect(table.view("أ").removed).toEqual(["poll"]);
  });
});

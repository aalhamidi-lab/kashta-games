import { describe, expect, it } from "vitest";

import { TRAVEL_MS } from "#game/index.ts";
import { askOn, openRound, setTable } from "#game/test/table.ts";
import { stepsFor } from "#web/host/steps.ts";
import { roundWords } from "#web/stage/results/round-words.ts";

describe("the end of a round", () => {
  it("tells the host of a poll that nobody was rated in which button stands below", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "poll");
    table.host({ type: "reveal", ask: askOn(table).id });
    table.wait(TRAVEL_MS);
    table.host({ type: "stopRound", round: table.game.stage?.id ?? "" });
    const view = table.view("screen");
    const label = stepsFor(view, true).others?.[0]?.label ?? "";
    if (view.stage?.kind !== "round") throw new Error("the round is gone");
    expect(label).toBe("جولة ثانية");
    expect(roundWords(view.stage, view.people, true).detail).toContain(label);
    expect(roundWords(view.stage, view.people, false).detail).not.toContain(label);
  });
});

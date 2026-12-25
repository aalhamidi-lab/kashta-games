import { describe, expect, it } from "vitest";

import { openRound, setTable } from "#game/test/table.ts";
import { stepsFor } from "#web/host/steps.ts";
import { roundWords } from "#web/stage/results/round-words.ts";

describe("the end of a round", () => {
  it("tells the host of a poll about the button that stands below", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "poll");
    while (table.game.stage?.kind === "round" && !table.game.stage.isOver) {
      table.host({ type: "next", ask: table.game.stage.ask.id });
      table.wait(1000);
    }
    const view = table.view("screen");
    const label = stepsFor(view, true).main?.label ?? "";
    if (view.stage?.kind !== "round") throw new Error("the round is gone");
    expect(label).toBe("جولة ثانية");
    expect(roundWords(view.stage, view.people, true).detail).toContain(label);
    expect(roundWords(view.stage, view.people, false).detail).not.toContain(label);
  });
});

import { describe, expect, it } from "vitest";

import { setTable, turnOn, type Table } from "#game/test/table.ts";
import { stepsFor } from "#web/host/steps.ts";

const stepsOn = (table: Table) => {
  const { main, others = [] } = stepsFor(table.view("screen"), true);
  return { main: main?.label ?? null, others: others.map(({ label }) => label) };
};

describe("the host's bar in «حيّ من جانا»", () => {
  it("offers one other card, and nobody after the last one", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "hello" });
    expect(stepsOn(table).main).toBe("اسحب");
    table.host({ type: "draw", after: null });
    const { id: first } = turnOn(table);
    expect(stepsOn(table)).toEqual({ main: "ابدأ", others: ["غيّر البطاقة", "غيّر المتكلم"] });
    table.host({ type: "changeTopic", turn: first });
    expect(stepsOn(table).others).toEqual(["غيّر المتكلم"]);

    table.host({ type: "begin", turn: first });
    table.host({ type: "finish", turn: first });
    expect(stepsOn(table).main).toBe("اللي بعده");
    table.host({ type: "draw", after: first });
    const { id: last } = turnOn(table);
    table.host({ type: "begin", turn: last });
    table.host({ type: "finish", turn: last });
    expect(stepsOn(table)).toEqual({ main: null, others: [] });
  });
});

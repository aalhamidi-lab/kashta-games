import { describe, expect, it } from "vitest";

import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { cookCall } from "#web/stage/turn/turn-call.ts";

const HOST = "host-phone";

const callOn = (table: Table, device: string) => {
  const view = table.view(device);
  if (view.stage?.kind !== "round" || view.stage.ask.kind !== "dish") throw new Error("no dish in view");
  return cookCall(view.stage.ask, view)?.title;
};

const cookOf = (table: Table) => {
  const ask = askOn(table);
  return table.game.people.find(({ id }) => ask.kind === "dish" && id === ask.cook)?.name ?? "";
};

// what: what each phone reads in the turn of each person, for as long as it takes everyone to have one.
const titlesOn = (table: Table, devices: string[]) => {
  const titles = new Map<string, (string | undefined)[]>();
  openRound(table, "dish");
  for (let turn = 0; turn < 6; turn += 1) {
    titles.set(
      cookOf(table),
      devices.map(device => callOn(table, device))
    );
    table.untilNext();
  }
  return titles;
};

describe("whose turn it is to pick a letter", () => {
  it("is clear to a host who also presses for someone without a phone", () => {
    const table = setTable();
    table.act(HOST, { type: "join", name: "سعد", isReturning: false });
    table.join("نورة");
    table.host({ type: "seat", name: "جدتي" });
    expect(titlesOn(table, [HOST, "نورة"])).toEqual(
      new Map([
        ["سعد", ["دورك!", "الدور على سعد"]],
        ["نورة", ["الدور على نورة", "دورك!"]],
        ["جدتي", ["اضغط حرف جدتي", "الدور على جدتي"]],
      ])
    );
  });

  it("goes by name on one phone, which nobody owns", () => {
    const table = setTable();
    table.act(HOST, { type: "join", name: "سعد", isReturning: false });
    table.host({ type: "seat", name: "جدتي" });
    expect(titlesOn(table, [HOST])).toEqual(
      new Map([
        ["سعد", ["الدور على سعد"]],
        ["جدتي", ["الدور على جدتي"]],
      ])
    );
  });
});

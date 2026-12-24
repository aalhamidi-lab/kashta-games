import { describe, expect, it } from "vitest";

import { balloonsOn, placesOf, pop, popAllRight, skyOver } from "#game/test/sky.ts";
import { openRound, setTable, type Table } from "#game/test/table.ts";
import { arabicNumber, counted, MISTAKES } from "#web/copy/arabic.ts";
import { skyWords } from "#web/stage/balloons/sky-words.ts";

const tableOf = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  openRound(table, "balloons");
  return table;
};

// what: what a phone reads when the last balloon is gone.
const wordsOn = (table: Table, device: string) => {
  const { stage, people, me } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "balloons") throw new Error("no balloons on stage");
  return skyWords(stage.ask, { people, me, next: stage.queue[0] });
};

const popFirst = (table: Table, device: string, isRight: boolean) => {
  const [place = -1] = placesOf(table, isRight);
  pop(table, device, place);
};

describe("the words at the end of a sky", () => {
  it("tell each one what they popped, and who has the most", () => {
    const table = tableOf("سعد", "نورة", "خالد");
    popFirst(table, "نورة", true);
    popAllRight(table, "سعد");
    skyOver(table);
    expect(wordsOn(table, "سعد")).toEqual({ mood: "cheer", title: "كلها صح!", detail: "وأنت الأعلى!" });
    expect(wordsOn(table, "نورة")).toMatchObject({ mood: "cheer", detail: expect.stringContaining("الأعلى: سعد") });
    expect(wordsOn(table, "خالد")).toMatchObject({ mood: "oops", title: "ولا بالون صح" });
    expect(wordsOn(table, "stranger")).toMatchObject({ mood: "hello", title: "طارت البالونات" });
  });

  it("explain why a right balloon paid nothing", () => {
    const table = tableOf("سعد", "نورة");
    const [right = -1] = placesOf(table, true);
    pop(table, "سعد", right);
    pop(table, "سعد", placesOf(table, false).find(place => place > right) ?? -1);
    skyOver(table);
    expect(wordsOn(table, "سعد")).toEqual({
      mood: "oops",
      title: "١ صح وغلطة",
      detail: "بس الغلط أكل نقاطك",
    });
  });

  it("keep the praise for whoever popped no wrong one along with the right ones", () => {
    const table = tableOf("سعد", "نورة");
    for (const place of balloonsOn(table).balloons.keys()) pop(table, "سعد", place);
    skyOver(table);
    const [right, wrong] = [placesOf(table, true).length, placesOf(table, false).length];
    expect(wordsOn(table, "سعد").title).toBe(`${arabicNumber(right)} صح و${counted(wrong, MISTAKES)}`);
  });

  it("say so when nobody has a point", () => {
    const table = tableOf("سعد", "نورة");
    skyOver(table);
    expect(wordsOn(table, "سعد").detail).toBe("ما أحد جمع نقاط");
  });

  it("name whoever has the phone, and who takes it next", () => {
    const table = setTable();
    table.host({ type: "seat", name: "سعد" });
    table.host({ type: "seat", name: "نورة" });
    openRound(table, "balloons");
    popFirst(table, "host-phone", true);
    skyOver(table);
    const { title, detail } = wordsOn(table, "host-phone");
    const isSaad = title.startsWith("سعد: ١ صح من ");
    expect(isSaad || title.startsWith("نورة: ١ صح من ")).toBe(true);
    expect(detail).toBe(`الدور الجاي: ${isSaad ? "نورة" : "سعد"}`);
  });
});

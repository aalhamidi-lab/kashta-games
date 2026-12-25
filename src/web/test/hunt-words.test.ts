import { describe, expect, it } from "vitest";

import { balloonsOn, hit, hitAllRight, huntOver, targetsOf } from "#game/test/hunt.ts";
import { openRound, setTable, type Table } from "#game/test/table.ts";
import { arabicNumber, counted, MISTAKES } from "#web/copy/arabic.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { huntWords } from "#web/stage/hunt/hunt-words.ts";
import { isLong, nameOf, wantedName } from "#web/stage/whack/wanted-words.ts";

const tableWith = (segment: "balloons" | "whack", ...names: string[]) => {
  const table = setTable();
  table.join(...names);
  openRound(table, segment);
  return table;
};
const tableOf = (...names: string[]) => tableWith("balloons", ...names);

// what: what a phone reads when the last balloon is gone.
const wordsOn = (table: Table, device: string) => {
  const { stage, people, me } = table.view(device);
  if (stage?.kind !== "round" || !isHuntView(stage.ask)) throw new Error("nothing to hit on stage");
  return huntWords(stage.ask, { people, me, next: stage.queue[0] });
};

const popFirst = (table: Table, device: string, isRight: boolean) => {
  const [place = -1] = targetsOf(table, isRight);
  hit(table, device, place);
};

describe("the words at the end of a sky", () => {
  it("tell each one what they popped, and who has the most", () => {
    const table = tableOf("سعد", "نورة", "خالد");
    popFirst(table, "نورة", true);
    hitAllRight(table, "سعد");
    huntOver(table);
    expect(wordsOn(table, "سعد")).toEqual({ mood: "cheer", title: "كلها صح!", detail: "وأنت الأعلى!" });
    expect(wordsOn(table, "نورة")).toMatchObject({ mood: "cheer", detail: expect.stringContaining("الأعلى: سعد") });
    expect(wordsOn(table, "خالد")).toMatchObject({ mood: "oops", title: "ولا بالون صح" });
    expect(wordsOn(table, "stranger")).toMatchObject({ mood: "hello", title: "طارت البالونات" });
  });

  it("explain why a right balloon paid nothing", () => {
    const table = tableOf("سعد", "نورة");
    const [right = -1] = targetsOf(table, true);
    hit(table, "سعد", right);
    hit(table, "سعد", targetsOf(table, false).find(place => place > right) ?? -1);
    huntOver(table);
    expect(wordsOn(table, "سعد")).toEqual({
      mood: "oops",
      title: "١ صح وغلطة",
      detail: "بس الغلط أكل نقاطك",
    });
  });

  it("keep the praise for whoever popped no wrong one along with the right ones", () => {
    const table = tableOf("سعد", "نورة");
    for (const place of balloonsOn(table).targets.keys()) hit(table, "سعد", place);
    huntOver(table);
    const [right, wrong] = [targetsOf(table, true).length, targetsOf(table, false).length];
    expect(wordsOn(table, "سعد").title).toBe(`${arabicNumber(right)} صح و${counted(wrong, MISTAKES)}`);
  });

  it("say so when nobody has a point", () => {
    const table = tableOf("سعد", "نورة");
    huntOver(table);
    expect(wordsOn(table, "سعد").detail).toBe("ما أحد جمع نقاط");
  });

  it("name whoever has the phone, and who takes it next", () => {
    const table = setTable();
    table.host({ type: "seat", name: "سعد" });
    table.host({ type: "seat", name: "نورة" });
    openRound(table, "balloons");
    popFirst(table, "host-phone", true);
    huntOver(table);
    const { title, detail } = wordsOn(table, "host-phone");
    const isSaad = title.startsWith("سعد: ١ صح من ");
    expect(isSaad || title.startsWith("نورة: ١ صح من ")).toBe(true);
    expect(detail).toBe(`الدور الجاي: ${isSaad ? "نورة" : "سعد"}`);
  });
});

describe("the words at the end of the pots", () => {
  it("tell each one how many they hit, and who has the most", () => {
    const table = tableWith("whack", "سعد", "نورة", "خالد");
    hitAllRight(table, "سعد");
    huntOver(table);
    expect(wordsOn(table, "سعد")).toEqual({ mood: "cheer", title: "كلها صح!", detail: "وأنت الأعلى!" });
    expect(wordsOn(table, "خالد")).toMatchObject({ mood: "oops", title: "ولا ضربة صح" });
    expect(wordsOn(table, "stranger")).toMatchObject({ mood: "hello", title: "خلص الجلد" });
  });
});

describe("the sign with whom to hit", () => {
  const saad = { person: "saad", name: "سعد", face: 0 };

  it("tells whoever is on it to hit themselves, and everyone else their name", () => {
    expect(wantedName(saad, "saad")).toBe("نفسك!");
    expect(wantedName(saad, "noura")).toBe("سعد");
  });

  it("calls everyone by name on a phone that goes around", () => {
    expect(wantedName(saad, null)).toBe("سعد");
  });

  it("knows the characters who are not at the table by their own names", () => {
    expect(nameOf({ person: null, name: null, face: 5 })).toBe("حبحب");
    expect(wantedName({ person: null, name: null, face: 5 }, null)).toBe("حبحب");
  });

  it("writes a name of several words in smaller letters", () => {
    expect([isLong("سعد"), isLong("عبدالرحمن"), isLong("أبو عبدالرحمن")]).toEqual([false, false, true]);
  });
});

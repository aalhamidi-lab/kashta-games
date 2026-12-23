import { describe, expect, test } from "bun:test";

import { pickFresh } from "@/modules/game/chance";

const itself = (item: string) => item;
const random = () => 0.5;

const drawAll = (items: string[], times: number) =>
  Array.from({ length: times }).reduce<{ drawn: string[]; used: string[] }>(
    ({ drawn, used }) => {
      const next = pickFresh({ items, keyOf: itself, used, random });
      return next === null ? { drawn, used } : { drawn: [...drawn, next.item], used: next.used };
    },
    { drawn: [], used: [] }
  ).drawn;

describe("drawing without repeats", () => {
  test("every item comes up once before any comes up again", () => {
    const drawn = drawAll(["أ", "ب", "ج"], 6);
    expect(new Set(drawn.slice(0, 3))).toEqual(new Set(["أ", "ب", "ج"]));
    expect(new Set(drawn.slice(3))).toEqual(new Set(["أ", "ب", "ج"]));
  });

  test("starting over forgets only the items it draws from", () => {
    const next = pickFresh({ items: ["أ"], keyOf: itself, used: ["أ", "من فئة ثانية"], random });
    expect(next?.used).toEqual(["من فئة ثانية", "أ"]);
  });

  test("the preferred items run out before the others come up", () => {
    const pickPreferred = (used: string[]) =>
      pickFresh({ items: ["سهل", "صعب"], keyOf: itself, used, prefer: item => item === "صعب", random })?.item;
    expect(pickPreferred([])).toBe("صعب");
    expect(pickPreferred(["صعب"])).toBe("سهل");
  });

  test("nothing to draw from gives nothing", () => {
    expect(pickFresh({ items: [], keyOf: itself, used: [], random })).toBeNull();
  });
});

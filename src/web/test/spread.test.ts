import { describe, expect, it } from "vitest";

import { spread } from "#web/stage/dial/spread.ts";

const aimsAt = (...places: number[]) => Object.fromEntries(places.map((place, no) => [`p${no}`, place]));

const smallestGap = (stands: number[]) => Math.min(...stands.slice(1).map((stand, no) => stand - (stands[no] ?? 0)));

describe("where the faces over the strip stand", () => {
  it("leaves those who are far apart where they point", () => {
    expect(spread(aimsAt(10, 50, 90)).map(({ stand }) => stand)).toEqual([10, 50, 90]);
  });

  it.each([
    [[0, 0, 0, 0, 0], 15],
    [[100, 100, 100, 100, 100], 15],
    [[28, 28, 29, 30, 30, 31, 35], 7],
    [Array.from({ length: 15 }, () => 97), 6.6],
  ])("keeps the faces of a crowd apart and on the strip", (places, gap) => {
    const stands = spread(aimsAt(...places)).map(({ stand }) => stand);
    expect(smallestGap(stands)).toBeGreaterThanOrEqual(gap - 0.001);
    expect(stands[0]).toBeGreaterThanOrEqual(0);
    expect(stands.at(-1)).toBeLessThanOrEqual(100);
  });

  it("puts many of them in two rows, by turns", () => {
    expect(spread(aimsAt(1, 2, 3, 4, 5, 6)).map(({ row }) => row)).toEqual([0, 1, 0, 1, 0, 1]);
  });
});

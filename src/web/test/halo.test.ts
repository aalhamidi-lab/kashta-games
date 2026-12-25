import { describe, expect, it } from "vitest";

import { haloAround, SMALL, WIDEST_HALO } from "#web/globe/halo.ts";

const INK = 5;

const small = Array.from({ length: SMALL }, (_, size) => size);

describe("the ring around a small country", () => {
  it.each(small)("leaves the shape of a country of %i pixels in sight", size => {
    expect(haloAround(size) - INK / 2).toBeGreaterThan(size + 3);
  });

  it("is not drawn around a country that a finger does not cover", () => {
    expect(haloAround(SMALL)).toBe(0);
    expect(haloAround(40)).toBe(0);
  });

  it("stays within the room that the name of the country leaves for it", () => {
    for (const size of small) expect(haloAround(size) + INK / 2).toBeLessThanOrEqual(WIDEST_HALO);
  });
});

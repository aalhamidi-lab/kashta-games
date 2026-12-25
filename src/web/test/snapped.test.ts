import { expect, it } from "vitest";

import { snapped } from "#web/stage/search/snapped.ts";

const SIZE = 8;
const at = (row: number, column: number) => row * SIZE + column;

it("keeps a finger that wanders on the straight line it means", () => {
  expect(snapped(at(2, 1), at(2, 6), SIZE)).toBe(at(2, 6));
  expect(snapped(at(2, 1), at(3, 6), SIZE), "a little too low").toBe(at(2, 6));
  expect(snapped(at(1, 4), at(6, 3), SIZE), "a little aside").toBe(at(6, 4));
  expect(snapped(at(1, 1), at(5, 4), SIZE), "nearly slanted").toBe(at(5, 5));
  expect(snapped(at(5, 5), at(1, 2), SIZE), "from the end of a word to its start").toBe(at(1, 1));
  expect(snapped(at(3, 3), at(3, 3), SIZE)).toBe(at(3, 3));
});

it("never leaves the letters", () => {
  for (let from = 0; from < SIZE * SIZE; from += 1) {
    for (let under = 0; under < SIZE * SIZE; under += 1) {
      const to = snapped(from, under, SIZE);
      expect(to).toBeGreaterThanOrEqual(0);
      expect(to).toBeLessThan(SIZE * SIZE);
      const rows = Math.abs(Math.floor(to / SIZE) - Math.floor(from / SIZE));
      const columns = Math.abs((to % SIZE) - (from % SIZE));
      expect(rows === 0 || columns === 0 || rows === columns).toBe(true);
    }
  }
});

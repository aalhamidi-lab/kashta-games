import { expect, it } from "vitest";

import { ratingDueAt } from "#web/stage/closing/use-rating-due.ts";

it("asks about the game after the prize was seen, and after half a minute when no box is opened", () => {
  expect(ratingDueAt({ calledAt: 1000, openedAt: null })).toBe(31_000);
  expect(ratingDueAt({ calledAt: 1000, openedAt: 4000 })).toBe(12_000);
  expect(ratingDueAt({ calledAt: 1000, openedAt: 30_000 }), "a box in the last second still shows its prize").toBe(
    38_000
  );
  expect(ratingDueAt({ calledAt: 1000, openedAt: 40_000 }), "a late box does not take it away").toBe(31_000);
});

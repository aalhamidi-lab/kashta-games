import { expect, it } from "vitest";

import { PLAYABLE } from "#game/index.ts";
import { lookOf } from "#web/looks/look-of.ts";

it("has a picture from inside every segment that an evening can hold", () => {
  expect([...PLAYABLE, "closing" as const].filter(segment => lookOf(segment) === null)).toEqual([]);
});

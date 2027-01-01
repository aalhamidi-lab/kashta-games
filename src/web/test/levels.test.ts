import { describe, expect, it } from "vitest";

import { LEVELLED } from "#game/index.ts";
import { levelHint, LEVELS } from "#web/host/levels.ts";

// why: on the smallest phone that we care for, a longer line would break in two and move the buttons.
const LONGEST = 38;

const hintsOf = (segment: (typeof LEVELLED)[number] | null) => LEVELS.map(({ value }) => levelHint(value, segment));

describe("the words about a level", () => {
  it("are its own in every segment, and short enough for one line", () => {
    const all = [null, ...LEVELLED].flatMap(hintsOf);
    expect(all).toHaveLength((LEVELLED.length + 1) * LEVELS.length);
    expect(new Set(all).size).toBe(all.length);
    expect(all.filter(hint => hint.length > LONGEST)).toEqual([]);
  });

  it("do not shout beside a verse or a prophet", () => {
    expect([...hintsOf("verse"), ...hintsOf("prophet")].filter(hint => /[!؟]/.test(hint))).toEqual([]);
  });
});

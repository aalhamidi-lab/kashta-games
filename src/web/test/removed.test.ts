import { describe, expect, it } from "vitest";

import { CONTESTS, REMOVED_AT_FIRST, SHARES } from "#game/index.ts";
import { groupsWithout } from "#web/copy/segments.ts";
import { deckGroups, whereShown } from "#web/owner/deck-groups.ts";

describe("what a removed segment leaves behind", () => {
  it("nothing on the menu, and no group without segments", () => {
    const [contests, shares] = groupsWithout(REMOVED_AT_FIRST);
    expect(contests?.segments).toEqual(CONTESTS);
    expect(shares?.segments).toEqual(["talk"]);
    expect(groupsWithout(SHARES).map(({ group }) => group)).toEqual(["contests"]);
  });

  it("its content in the owner's page, apart from what the game shows", () => {
    const groups = Object.fromEntries(deckGroups(REMOVED_AT_FIRST).map(({ group, decks }) => [group, decks]));
    expect(groups.shares).toEqual(["topics"]);
    expect(groups.removed).toEqual(["stories", "wisdom", "polls"]);
    expect(deckGroups([]).map(({ group }) => group)).toEqual(["contests", "shares"]);
  });

  it("a word on where the rest of its content still turns up", () => {
    expect(whereShown("questions", ["fast"])).toBe("تطلع في «المسابقة» و«من الرابح الأكبر؟» و«أكمل الآية»");
    expect(whereShown("stories", ["story"])).toContain("«قصة وعبرة» محذوفة");
  });
});

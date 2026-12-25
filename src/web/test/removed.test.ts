import { describe, expect, it } from "vitest";

import { CONTESTS, PLAYABLE, SHARES } from "#game/index.ts";
import { groupsWithout, NEW_SEGMENTS } from "#web/copy/segments.ts";
import { deckGroups, whereShown } from "#web/owner/deck-groups.ts";

describe("what a removed segment leaves behind", () => {
  it("nothing on the menu, and no group without segments", () => {
    const [, , contests, shares, ending] = groupsWithout(["story"]);
    expect(contests?.segments).toEqual(CONTESTS.filter(segment => !NEW_SEGMENTS.includes(segment)));
    expect(shares?.segments).toEqual(["talk", "wisdom", "poll"]);
    expect(ending?.segments).toEqual(["kind", "closing"]);
    expect(groupsWithout(["kind"]).at(-1)?.segments).toEqual(["closing"]);
    expect(groupsWithout(SHARES).map(({ group }) => group)).toEqual(["new", "warmups", "contests", "ending"]);
    expect(groupsWithout(NEW_SEGMENTS).map(({ group }) => group)).toEqual(["warmups", "contests", "shares", "ending"]);
  });

  it("every segment on one shelf only, with the newest apart", () => {
    const shelves = groupsWithout([]);
    expect(shelves[0]).toEqual({ group: "new", segments: NEW_SEGMENTS });
    expect(shelves.flatMap(({ segments }) => segments).sort()).toEqual([...PLAYABLE, "closing"].sort());
  });

  it("its content in the owner's page, apart from what the game shows", () => {
    const groups = Object.fromEntries(
      deckGroups(["story", "wisdom", "poll"]).map(({ group, decks }) => [group, decks])
    );
    expect(groups.shares).toEqual(["topics"]);
    expect(groups.removed).toEqual(["stories", "wisdom", "polls"]);
    expect(deckGroups([]).map(({ group }) => group)).toEqual(["warmups", "contests", "shares"]);
  });

  it("a word on where the rest of its content still turns up", () => {
    expect(whereShown("questions", ["fast"])).toBe("تطلع في «المسابقة» و«من الرابح الأكبر؟» و«أكمل الآية»");
    expect(whereShown("stories", ["story"])).toContain("«قصة وعبرة» محذوفة");
  });
});

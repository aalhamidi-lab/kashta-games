import { describe, expect, it } from "vitest";

import { CONTESTS, GAMES, PLAYABLE, SHARES } from "#game/index.ts";
import { groupsWithout, NEW_SEGMENTS } from "#web/copy/segments.ts";
import { deckGroups, whereShown } from "#web/owner/deck-groups.ts";

describe("what a removed segment leaves behind", () => {
  it("nothing on the menu, and no group without segments", () => {
    const shelves = Object.fromEntries(groupsWithout(["story"]).map(({ group, segments }) => [group, segments]));
    expect(shelves.contests).toEqual(CONTESTS.filter(segment => !NEW_SEGMENTS.includes(segment)));
    expect(shelves.games).toEqual(GAMES);
    expect(shelves.shares).toEqual(["poll", "talk", "wisdom", "funny", "tale"]);
    expect(shelves.ending).toEqual(["kind", "titles", "closing"]);
    expect(groupsWithout(["kind"]).at(-1)?.segments).toEqual(["titles", "closing"]);
    expect(groupsWithout(SHARES).map(({ group }) => group)).not.toContain("shares");
    expect(groupsWithout(NEW_SEGMENTS).map(({ group }) => group)).toEqual([
      "warmups",
      "contests",
      "games",
      "shares",
      "ending",
    ]);
  });

  it("every segment on one shelf only", () => {
    const shelved = groupsWithout([]).flatMap(({ segments }) => segments);
    expect(shelved.sort()).toEqual([...PLAYABLE, "closing"].sort());
  });

  it("its content in the owner's page, apart from what the game shows", () => {
    const groups = Object.fromEntries(
      deckGroups(["story", "wisdom", "poll"]).map(({ group, decks }) => [group, decks])
    );
    expect(groups.shares).toEqual(["topics", "openings", "tales"]);
    expect(groups.removed).toEqual(["stories", "wisdom", "polls"]);
    expect(deckGroups([]).map(({ group }) => group)).toEqual(["warmups", "contests", "games", "shares"]);
  });

  it("a word on where the rest of its content still turns up", () => {
    expect(whereShown("questions", ["fast"])).toBe("تطلع في «المسابقة» و«من الرابح الأكبر؟» و«أكمل الآية»");
    expect(whereShown("stories", ["story"])).toContain("«قصة وعبرة» محذوفة");
  });
});

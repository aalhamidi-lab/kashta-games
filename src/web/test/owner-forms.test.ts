import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { DECKS } from "#content/edits.ts";
import { DECK_FORMS } from "#web/owner/decks.ts";
import { editsFrom } from "#web/owner/edits-from.ts";

describe("the owner's forms", () => {
  it.each(DECKS)("reads every item of %s back exactly as it was", deck => {
    const rows = DECK_FORMS[deck].rows(bundledBank);
    const items = rows.map(({ id, draft }) => editsFrom(deck, draft, id)?.[0]?.item);
    expect(items).toEqual(bundledBank[deck]);
  });

  it("turns a pasted list into one item for each line", () => {
    const edits = editsFrom("topics", { text: " أول \n\nثاني\n" }, null) ?? [];
    expect(edits.map(({ item }) => item)).toMatchObject([{ text: "أول" }, { text: "ثاني" }]);
    expect(new Set(edits.map(({ item }) => item.id)).size).toBe(2);
  });

  it("keeps a line break inside an item that is being changed", () => {
    expect(editsFrom("wisdom", { text: "سطر\nوسطر" }, "w-aaaa")).toHaveLength(1);
  });

  it("refuses a repeated option and an empty form", () => {
    const draft = DECK_FORMS.questions.rows(bundledBank)[0]?.draft ?? {};
    expect(editsFrom("questions", { ...draft, wrong1: draft.answer ?? "" }, null)).toBeNull();
    expect(editsFrom("polls", { text: "موقف", option1: "خيار واحد" }, null)).toBeNull();
    expect(editsFrom("topics", { text: " \n " }, null)).toBeNull();
  });

  it("reads the words of the balloons from lines or commas, and refuses too few, too long or repeated", () => {
    const draft = { topic: "فواكه", right: "تفاح\nموز\n\nتين\nعنب", wrong: "جزر، خس، ثوم, بصل" };
    expect(editsFrom("balloons", draft, "b-aaaa")?.[0]?.item).toEqual({
      id: "b-aaaa",
      topic: "فواكه",
      right: ["تفاح", "موز", "تين", "عنب"],
      wrong: ["جزر", "خس", "ثوم", "بصل"],
    });
    expect(editsFrom("balloons", { ...draft, right: "تفاح\nموز\nتين" }, null)).toBeNull();
    expect(editsFrom("balloons", { ...draft, right: `${draft.right}\n${"طويلة".repeat(4)}` }, null)).toBeNull();
    expect(editsFrom("balloons", { ...draft, wrong: "جزر، خس، ثوم، تفاح" }, null)).toBeNull();
  });

  it("refuses a line of poetry with more words than a player could put back in order", () => {
    const half = "كلمة ".repeat(31);
    expect(editsFrom("lines", { first: half, second: half }, null)).toBeNull();
    expect(editsFrom("lines", { first: half, second: "كلمة" }, null)).toHaveLength(1);
  });
});

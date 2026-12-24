import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { activeCategories, quizCategories, VERSE_CATEGORY } from "#content/categories.ts";
import { withEdits } from "#content/edits.ts";
import { BankSchema } from "#content/schema.ts";

const { images, removed, ...decks } = bundledBank;

describe("the bundled bank", () => {
  it("has every deck and no id twice", () => {
    const ids = Object.values(decks)
      .flat()
      .map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.values(decks).every(items => items.length >= 10)).toBe(true);
    expect(images).toEqual([]);
  });

  it("starts without the segments that the owner took out", () => {
    expect(new Set(removed)).toEqual(new Set(["poll", "wisdom", "kind", "story"]));
  });

  it("passes over a segment it does not know, and never takes out the break", () => {
    const { removed: known } = v.parse(BankSchema, { ...bundledBank, removed: ["juggling", "idle", "line"] });
    expect(known).toEqual(["line"]);
  });

  it("gives a source for every question about religion", () => {
    const religious = new Set(["القرآن الكريم", "السيرة والصحابة", "فقه وعبادات", VERSE_CATEGORY]);
    const unsourced = bundledBank.questions.filter(
      ({ category, reference }) => religious.has(category) && reference === ""
    );
    expect(unsourced).toEqual([]);
  });

  it("keeps verses out of the quiz", () => {
    expect(quizCategories(bundledBank.questions)).not.toContain(VERSE_CATEGORY);
    expect(activeCategories(bundledBank.questions, [])).toHaveLength(9);
    expect(activeCategories(bundledBank.questions, ["فئة محذوفة"])).toHaveLength(9);
  });
});

describe("the owner's edits", () => {
  it("adds, changes and removes without touching the rest", () => {
    const [first, second] = bundledBank.topics;
    const edited = withEdits(bundledBank, [
      { id: first?.id ?? "", deck: "topics", item: null },
      { id: second?.id ?? "", deck: "topics", item: JSON.stringify({ id: second?.id, text: "موضوع معدّل" }) },
      { id: "t-mine", deck: "topics", item: JSON.stringify({ id: "t-mine", text: "موضوع جديد" }) },
    ]);
    expect(edited.topics).toHaveLength(bundledBank.topics.length);
    expect(edited.topics[0]).toEqual({ id: second?.id, text: "موضوع معدّل" });
    expect(edited.topics.at(-1)).toEqual({ id: "t-mine", text: "موضوع جديد" });
    expect(edited.questions).toEqual(bundledBank.questions);
  });

  it("leaves out a saved item that no longer fits, and keeps the rest", () => {
    const [first] = bundledBank.questions;
    const incomplete = (id = "") => ({ id, deck: "questions", item: JSON.stringify({ id, text: "سؤال بدون جواب" }) });
    const good = { id: "t-mine", deck: "topics", item: JSON.stringify({ id: "t-mine", text: "موضوع جديد" }) };
    const edited = withEdits(bundledBank, [incomplete("q-broken"), incomplete(first?.id), good]);
    expect(edited.questions).toEqual(bundledBank.questions);
    expect(edited.topics.at(-1)?.id).toBe("t-mine");
  });
});

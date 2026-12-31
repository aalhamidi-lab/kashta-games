import * as v from "valibot";
import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { activeCategories, quizCategories, VERSE_CATEGORY } from "#content/categories.ts";
import { withEdits } from "#content/edits.ts";
import { BankSchema } from "#content/schema.ts";
import { originsOf } from "#content/verse-origins.ts";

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

  it("has something of every level in every deck", () => {
    const levelsOf = (items: { level: number | null }[]) => new Set(items.map(({ level }) => level));
    // why: pictures to remember are made hard by their number, so few of them need to be hard themselves.
    const { sights: _sights, ...others } = decks;
    const lacking = Object.entries(others).filter(([, items]) => ![1, 2, 3].every(level => levelsOf(items).has(level)));
    expect(lacking.map(([deck]) => deck)).toEqual([]);
    expect(Object.values(decks).every(items => !levelsOf(items).has(null))).toBe(true);
  });

  it("starts with every segment in the game", () => {
    expect(removed).toEqual([]);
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

  it("names the surah of every hard verse, and of no easy one", () => {
    const verses = bundledBank.questions.filter(({ category }) => category === VERSE_CATEGORY);
    const named = (wanted: number) =>
      verses.filter(({ level, text }) => level === wanted && text.startsWith("أكمل من سورة")).length;
    const count = (wanted: number) => verses.filter(({ level }) => level === wanted).length;
    expect(count(3)).toBeGreaterThanOrEqual(20);
    expect(named(3)).toBe(count(3));
    expect(named(1)).toBe(0);
    expect(new Set(verses.map(({ text }) => text)).size).toBe(verses.length);
  });

  it("knows where every ending of every verse stands", () => {
    const verses = bundledBank.questions.filter(({ category }) => category === VERSE_CATEGORY);
    const missing = verses.filter(verse => {
      const origins = originsOf(verse, [verse.answer, ...verse.wrong]);
      return origins.length !== 6 || origins.includes("");
    });
    expect(missing).toEqual([]);
    expect(originsOf({ id: verses[0]?.id ?? "" }, ["كلام كتبه المدير"])).toEqual([""]);
    expect(originsOf({ id: "q-0000" }, ["أي جواب"])).toEqual([]);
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
    expect(edited.topics[0]).toEqual({ id: second?.id, level: null, text: "موضوع معدّل" });
    expect(edited.topics.at(-1)).toEqual({ id: "t-mine", level: null, text: "موضوع جديد" });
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

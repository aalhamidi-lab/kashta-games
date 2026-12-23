import { describe, expect, test } from "bun:test";

import { bundledContent, readContent, VERSE_CATEGORY } from "@/modules/content";

const { bank } = bundledContent();
const categoriesOf = (raw: unknown) => new Set(readContent(raw).bank.questions.map(question => question.category));

const OWN_QUESTION = ["عام", "سؤال من عندي", "إيه", ["لا", "يمكن", "ما أدري", "بكيفك", "أبد"], ""];

describe("reading a bank from the server", () => {
  test("a current bank comes through as the owner left it", () => {
    const raw = { qbank: 10, questions: [OWN_QUESTION], topics: ["موضوع"], slots: 12, cats: ["عام"] };
    const { bank: read, settings } = readContent(raw);
    expect(read.questions).toEqual([
      {
        category: "عام",
        text: "سؤال من عندي",
        answer: "إيه",
        wrong: ["لا", "يمكن", "ما أدري", "بكيفك", "أبد"],
        reference: "",
        level: null,
      },
    ]);
    expect(read.stories).toEqual([]);
    expect(settings).toMatchObject({ slots: 12, cats: ["عام"] });
  });

  test("difficulties are kept, and one we do not know counts as none", () => {
    const levelOf = (level: unknown) =>
      readContent({ qbank: 10, questions: [[...OWN_QUESTION, level]] }).bank.questions[0]?.level;
    expect([1, "3", 7, undefined].map(levelOf)).toEqual([1, 3, null, null]);
  });

  test("a bank from before the first release gains what later releases added", () => {
    const { bank: read } = readContent({ questions: [OWN_QUESTION] });
    expect(read.version).toBe(bank.version);
    expect(read.questions[0]?.text).toBe("سؤال من عندي");
    expect(categoriesOf({ questions: [OWN_QUESTION] })).toContain(VERSE_CATEGORY);
    expect([read.words, read.lines, read.stories]).toEqual([bank.words, bank.lines, bank.stories]);
  });

  test("the owner's own stories are not replaced", () => {
    expect(readContent({ stories: ["قصتي"] }).bank.stories).toEqual(["قصتي"]);
  });

  test("categories that were retired go away from old banks only", () => {
    const sports = ["رياضة", "كم لاعب في الفريق؟", "١١", ["٩", "١٠", "١٢", "٨", "٧"], ""];
    expect(categoriesOf({ qbank: 4, questions: [sports] })).not.toContain("رياضة");
    expect(categoriesOf({ qbank: 10, questions: [sports] })).toContain("رياضة");
    expect(readContent({ qbank: 4, cats: ["رياضة", "عام"] }).settings.cats).toEqual(["عام"]);
  });

  test("a question saved with three wrong options is topped up to five", () => {
    const known = bank.questions[0];
    const short = [known?.category, known?.text, known?.answer, known?.wrong.slice(0, 3)];
    expect(readContent({ qbank: 10, questions: [short] }).bank.questions[0]?.wrong).toEqual(known?.wrong ?? []);
  });

  test("a verse saved without its marks takes the reviewed text", () => {
    const verse = bank.questions.find(question => question.category === VERSE_CATEGORY);
    const bare = (text = "") => text.normalize("NFC").replaceAll(/[\u064B-\u065F\u06D6-\u06ED]/g, "");
    const saved = [VERSE_CATEGORY, bare(verse?.text), bare(verse?.answer), ["أ", "ب", "ج", "د", "هـ"], ""];
    const read = readContent({ qbank: 5, questions: [saved] }).bank.questions;
    expect(read.filter(question => question.text === verse?.text)).toEqual(verse ? [verse] : []);
  });
});

describe("reading the settings", () => {
  test("choices the website saved as a number or a text both count", () => {
    expect(readContent({ lvl: 3, src: "img", dur: "90" }).settings).toMatchObject({ lvl: "3", src: "img", dur: 90 });
    expect(readContent({ lvl: "3" }).settings.lvl).toBe("3");
  });

  test("a game can go without a subtitle but not without a title", () => {
    expect(readContent({ title: "", sub: "" }).settings).toMatchObject({ title: "ملح اللمّة", sub: "" });
    expect(readContent({ title: "لمّة العيد" }).settings.title).toBe("لمّة العيد");
  });
});

describe("a bank that is not what we expect", () => {
  test("a broken answer from the server still gives a bank the game can play", () => {
    expect(readContent("خطأ").bank.questions.length).toBeGreaterThan(0);
    expect(readContent({ qbank: 10, questions: "?", polls: [null], cats: 5 })).toMatchObject({
      bank: { questions: [], polls: [{ text: "", options: [] }] },
      settings: { cats: [], slots: 6, src: "mix", lvl: "all" },
    });
  });
});

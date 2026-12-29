import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { withEdits, type Edit, type SavedEdit } from "#content/edits.ts";
import { fromOldSite } from "#content/old-site.ts";

const { questions, topics, stories, wisdom, polls, words, lines } = bundledBank;

const oldCopy = () => ({
  qbank: 10,
  title: "ملح اللمّة",
  sub: "تجمعنا على خير",
  slots: 12,
  dur: 90,
  rtime: 15,
  src: "img",
  qtime: 45,
  qcount: 20,
  fcount: 5,
  lvl: 2,
  cats: ["تاريخ"],
  images: ["abc123"],
  questions: questions.map(({ category, text, answer, wrong, reference, level }) => [
    category,
    text,
    answer,
    wrong,
    reference,
    level ?? 0,
  ]),
  topics: topics.map(({ text }) => text),
  stories: stories.map(({ text }) => text),
  wisdom: wisdom.map(({ text }) => text),
  polls: polls.map(({ text, options }) => [text, options]),
  words: words.map(({ hint, word }) => [hint, word]),
  lines: lines.map(({ halves, poet }) => [halves.join(" | "), poet]),
});

const saved = (edits: Edit[]): SavedEdit[] =>
  edits.map(({ deck, item }) => ({ id: item.id, deck, item: JSON.stringify(item) }));

describe("bringing the owner's content from the old site", () => {
  it("finds nothing to bring when the old site has no edits", () => {
    const old = fromOldSite(oldCopy(), bundledBank);
    expect(old.edits).toEqual([]);
    expect(old.skipped).toEqual([]);
    expect(Object.values(old.removed).flat()).toEqual([]);
    expect(old.images).toEqual(["abc123"]);
  });

  it("leaves alone what was added after the old site was written", () => {
    const old = oldCopy();
    const before = { words: old.words.slice(0, 41), polls: old.polls.slice(0, 12) };
    expect(old.words.length).toBeGreaterThan(before.words.length);
    expect(Object.values(fromOldSite({ ...old, ...before }, bundledBank).removed).flat()).toEqual([]);
  });

  it("carries the settings over", () => {
    expect(fromOldSite(oldCopy(), bundledBank).settings).toEqual({
      title: "ملح اللمّة",
      tagline: "تجمعنا على خير",
      seats: 12,
      talkSeconds: 90,
      rateSeconds: 15,
      topics: "images",
      answerSeconds: 45,
      quizCount: 20,
      fastCount: 5,
      level: 2,
      categories: ["تاريخ"],
      hasNasheed: true,
      hasNasheedInPlay: false,
      hasNarrator: true,
      prizes: [],
    });
  });

  it("keeps the quiz open to categories added later when the owner had all of them on", () => {
    const every = [...new Set(questions.map(({ category }) => category))];
    expect(fromOldSite({ ...oldCopy(), cats: every }, bundledBank).settings.categories).toEqual([]);
    expect(fromOldSite({ ...oldCopy(), cats: null }, bundledBank).settings.categories).toEqual([]);
  });

  it("brings what the owner added and changed, and drops what they removed", () => {
    const old = oldCopy();
    const [first, second] = old.questions;
    const changed = [second?.[0], second?.[1], second?.[2], second?.[3], "مرجع جديد", 3];
    const mine = ["تاريخ", "سؤال كتبته بنفسي؟", "نعم", ["لا", "يمكن", "أحيانًا", "نادرًا", "أبدًا"], "", 0];
    const result = fromOldSite({ ...old, questions: [...old.questions.slice(2), changed, mine] }, bundledBank);
    const bank = withEdits(bundledBank, saved(result.edits));

    expect(result.edits).toHaveLength(2);
    expect(result.removed.questions).toEqual([questions[0]?.id]);
    expect(first?.[1]).toBe(questions[0]?.text);
    expect(bank.questions.find(({ id }) => id === questions[1]?.id)).toMatchObject({
      reference: "مرجع جديد",
      level: 3,
    });
    expect(bank.questions.at(-1)).toMatchObject({ text: "سؤال كتبته بنفسي؟", level: null });
    expect(fromOldSite({ ...old, questions: [mine] }, bundledBank).edits[0]?.item.id).toBe(bank.questions.at(-1)?.id);
  });

  it("does not read missing questions as removed when the old copy was never upgraded", () => {
    const old = { ...oldCopy(), qbank: 3, questions: [], topics: [] };
    expect(Object.values(fromOldSite(old, bundledBank).removed).flat()).toEqual([]);
  });

  it("skips broken rows and names them", () => {
    const old = oldCopy();
    const broken = [["تاريخ", "سؤال بخيارين مكررين", "أ", ["ب", "ب", "ج", "د", "هـ"], "", 0], null, "نص"];
    expect(fromOldSite({ ...old, questions: [...old.questions, ...broken] }, bundledBank).skipped).toEqual([
      "سؤال بخيارين مكررين",
      "سطر فاضي",
      "سطر فاضي",
    ]);
  });
});

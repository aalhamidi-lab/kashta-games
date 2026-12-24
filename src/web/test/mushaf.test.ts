import { describe, expect, it } from "vitest";

import bank from "#content/bank.json" with { type: "json" };
import { quotesVerse, splitMushaf } from "#web/copy/mushaf.ts";

const marked = bank.questions.filter(({ text, reference }) => `${text}${reference}`.includes("﴿"));

describe("verses among other text", () => {
  it("sets only what is between the marks in the font of the mushaf", () => {
    const text = marked.map(({ reference }) => reference).find(reference => reference.includes("﴿")) ?? "";
    const runs = splitMushaf(text);
    expect(runs.map(run => run.text).join("")).toBe(text);
    expect(runs.filter(({ isMushaf }) => isMushaf).map(run => `﴿${run.text}﴾`)).toEqual(text.match(/﴿[^﴾]*﴾/g));
  });

  it("knows which questions quote a verse, so that no drawing stands beside one", () => {
    const quoted = bank.questions.filter(({ text, reference }) => quotesVerse(text) || quotesVerse(reference));
    expect(marked.length).toBeGreaterThan(0);
    expect(quoted.map(({ id }) => id)).toEqual(expect.arrayContaining(marked.map(({ id }) => id)));
    expect(quotesVerse("سيرة ابن هشام، والرحيق المختوم")).toBe(false);
    expect(quotesVerse("")).toBe(false);
  });
});

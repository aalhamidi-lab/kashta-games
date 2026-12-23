import { describe, expect, test } from "bun:test";

import { activeCategories, toggleCategory, VERSE_CATEGORY, type Question } from "@/modules/content";

const inCategory = (category: string): Question => ({
  category,
  text: category,
  answer: "",
  wrong: [],
  reference: "",
  level: null,
});
const QUESTIONS = ["تاريخ", "علوم", "تاريخ", VERSE_CATEGORY].map(inCategory);

describe("chosen categories", () => {
  test("no choice, or one that is gone from the bank, means all of them but the verses", () => {
    expect(activeCategories(QUESTIONS, [])).toEqual(["تاريخ", "علوم"]);
    expect(activeCategories(QUESTIONS, ["رياضة"])).toEqual(["تاريخ", "علوم"]);
    expect(activeCategories(QUESTIONS, ["علوم", "رياضة"])).toEqual(["علوم"]);
  });

  test("the first tap turns one off, and the last one cannot be turned off", () => {
    expect(toggleCategory(QUESTIONS, [], "تاريخ")).toEqual(["علوم"]);
    expect(toggleCategory(QUESTIONS, ["علوم"], "علوم")).toEqual(["علوم"]);
    expect(toggleCategory(QUESTIONS, ["علوم"], "تاريخ")).toEqual(["علوم", "تاريخ"]);
  });
});

import { VERSE_CATEGORY } from "#content/categories.ts";
import type { Deed } from "#game/titles-types.ts";

// what: which title a right answer in a category counts for. The rest count for the one who knew the most of everything.
const DEED_IN = new Map<string, Deed>([
  [VERSE_CATEGORY, "quran"],
  ["القرآن الكريم", "quran"],
  ["السيرة والصحابة", "religion"],
  ["فقه وعبادات", "religion"],
  ["حول العالم", "world"],
  ["جغرافيا", "world"],
  ["تاريخ", "history"],
  ["بر وكشتات", "wild"],
  ["أمثال وشعر", "folk"],
  ["معلومات عامة", "general"],
]);

export const topicOf = (category: string) => DEED_IN.get(category);

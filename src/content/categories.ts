import type { Question } from "#content/schema.ts";

export const VERSE_CATEGORY = "أكمل الآية";

export const quizCategories = (questions: Question[]) =>
  [...new Set(questions.map(question => question.category))].filter(category => category !== VERSE_CATEGORY);

// why: a category the owner renamed or emptied must not leave the quiz without questions.
export const activeCategories = (questions: Question[], chosen: string[]) => {
  const all = quizCategories(questions);
  const active = all.filter(category => chosen.includes(category));
  return active.length > 0 ? active : all;
};

// why: an empty list means every category, so one that the owner adds later is played without choosing it.
export const chosenOrEvery = (all: string[], chosen: string[]) =>
  all.every(category => chosen.includes(category)) ? [] : chosen;

const RELIGIOUS = new Set(["القرآن الكريم", "السيرة والصحابة", "فقه وعبادات", VERSE_CATEGORY]);

export const isReligious = (category: string) => RELIGIOUS.has(category);

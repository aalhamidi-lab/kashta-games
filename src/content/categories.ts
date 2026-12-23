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

export const toggleCategory = (questions: Question[], chosen: string[], category: string) => {
  const active = activeCategories(questions, chosen);
  if (!active.includes(category)) return [...active, category];

  const rest = active.filter(other => other !== category);
  return rest.length > 0 ? rest : [category];
};

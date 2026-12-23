import type { Question, Settings } from "@/modules/content/content.types";

export const VERSE_CATEGORY = "أكمل الآية";

export const quizCategories = (questions: Question[]) =>
  [...new Set(questions.map(question => question.category))].filter(category => category !== VERSE_CATEGORY);

export const activeCategories = (questions: Question[], chosen: Settings["cats"]) => {
  const all = quizCategories(questions);
  const active = chosen.filter(category => all.includes(category));
  return active.length > 0 ? active : all;
};

export const toggleCategory = (questions: Question[], chosen: Settings["cats"], category: string) => {
  const active = activeCategories(questions, chosen);
  if (!active.includes(category)) return [...active, category];

  const rest = active.filter(other => other !== category);
  return rest.length > 0 ? rest : [category];
};

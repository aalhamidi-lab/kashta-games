// what: a server bank saved before the last content release is raised step by step to the bundled one.
import { VERSE_CATEGORY } from "@/modules/content/categories";
import type { Bank, Content, Question } from "@/modules/content/content.types";

const QURAN_CATEGORY = "القرآن الكريم";
const FAITH_CATEGORIES = [QURAN_CATEGORY, "السيرة والصحابة", "فقه وعبادات"];
const SECOND_RELEASE_CATEGORIES = [...FAITH_CATEGORIES, "حول العالم"];
const RETIRED_CATEGORIES = new Set(["رياضة", "زمن الطيبين"]);
const FULL_WRONG_COUNT = 5;

const RENAMED: Record<string, string> = {
  "ما اسم ناقة النبي ﷺ التي هاجر عليها؟": "ما اسم ناقة النبي ﷺ المشهورة؟",
};
const CLARIFIED: Record<string, string> = {
  "من أول من أسلم من الرجال؟": "من أول من أسلم من الرجال الأحرار؟",
};

type Upgrade = (content: Content, bundled: Bank) => Content;

const byText = (questions: Question[]) => new Map(questions.map(question => [question.text, question]));

const withQuestions = (content: Content, questions: Question[]): Content => ({
  ...content,
  bank: { ...content.bank, questions },
});

const withMissing = (content: Content, candidates: Question[]) => {
  const known = byText(content.bank.questions);
  const missing = candidates.filter(question => !known.has(question.text));
  return withQuestions(content, [...content.bank.questions, ...missing]);
};

const withoutRetired = (categories: string[]) => categories.filter(category => !RETIRED_CATEGORIES.has(category));

const fillWrongOptions: Upgrade = (content, bundled) => {
  const known = byText(bundled.questions);
  return withQuestions(
    content,
    content.bank.questions.map(question => {
      if (question.wrong.length >= FULL_WRONG_COUNT) return question;

      const extra = (known.get(question.text)?.wrong ?? []).filter(
        option => !question.wrong.includes(option) && option !== question.answer
      );
      return { ...question, wrong: [...question.wrong, ...extra].slice(0, FULL_WRONG_COUNT) };
    })
  );
};

const addSecondReleaseCategories: Upgrade = (content, bundled) => {
  const { cats } = content.settings;
  const chosen = cats.length > 0 ? cats : content.bank.questions.map(question => question.category);
  const added = bundled.questions.filter(question => SECOND_RELEASE_CATEGORIES.includes(question.category));
  return {
    ...withMissing(content, added),
    settings: {
      ...content.settings,
      cats: withoutRetired([...new Set([...chosen, ...SECOND_RELEASE_CATEGORIES])]),
    },
  };
};

const addReferences: Upgrade = (content, bundled) => {
  const known = byText(bundled.questions);
  return withQuestions(
    content,
    content.bank.questions.map(question => {
      const text = RENAMED[question.text] ?? question.text;
      const source = known.get(text);
      const reference = source?.answer === question.answer ? source.reference : "";
      return { ...question, text, reference: question.reference || reference };
    })
  );
};

const addVersesAndSections: Upgrade = (content, bundled) => {
  const verses = bundled.questions.filter(question => question.category === VERSE_CATEGORY);
  const { bank, settings } = withMissing(content, verses);
  return {
    settings,
    bank: {
      ...bank,
      stories: bank.stories.length > 0 ? bank.stories : bundled.stories,
      wisdom: bank.wisdom.length > 0 ? bank.wisdom : bundled.wisdom,
      polls: bank.polls.length > 0 ? bank.polls : bundled.polls,
    },
  };
};

const dropRetiredCategories: Upgrade = content => ({
  settings: { ...content.settings, cats: withoutRetired(content.settings.cats) },
  bank: {
    ...content.bank,
    questions: content.bank.questions.filter(question => !RETIRED_CATEGORIES.has(question.category)),
  },
});

const skeleton = (text: string) =>
  text
    .replaceAll(/[^\u0621-\u063A\u0641-\u064A\u0671]/g, "")
    .replaceAll(/[\u0621-\u0627\u0671\u0648\u064A\u0649]/g, "")
    .replaceAll("ة", "ه")
    .replaceAll(/(.)\1+/g, "$1");

const adoptReviewedFaithText: Upgrade = (content, bundled) => {
  const keyOf = (text: string, answer: string) => `${skeleton(text)}|${skeleton(answer)}`;
  const reviewed = new Map(bundled.questions.map(question => [keyOf(question.text, question.answer), question]));
  const replaceable = new Set([VERSE_CATEGORY, ...FAITH_CATEGORIES]);
  return withQuestions(
    content,
    content.bank.questions.map(question => {
      const text = CLARIFIED[question.text] ?? question.text;
      const source = reviewed.get(keyOf(text, question.answer));
      return source !== undefined && replaceable.has(source.category) ? source : { ...question, text };
    })
  );
};

const addLevels: Upgrade = (content, bundled) => {
  const known = byText(bundled.questions);
  const graded = content.bank.questions.map(question => ({
    ...question,
    level: question.level ?? known.get(question.text)?.level ?? null,
  }));
  return withMissing(
    withQuestions(content, graded),
    bundled.questions.filter(question => question.category === QURAN_CATEGORY)
  );
};

const addPuzzles: Upgrade = (content, bundled) => ({
  ...content,
  bank: {
    ...content.bank,
    words: content.bank.words.length > 0 ? content.bank.words : bundled.words,
    lines: content.bank.lines.length > 0 ? content.bank.lines : bundled.lines,
  },
});

const UPGRADES: { to: number; apply: Upgrade }[] = [
  { to: 2, apply: addSecondReleaseCategories },
  { to: 3, apply: addReferences },
  { to: 4, apply: addVersesAndSections },
  { to: 5, apply: dropRetiredCategories },
  { to: 8, apply: adoptReviewedFaithText },
  { to: 9, apply: addLevels },
  { to: 10, apply: addPuzzles },
];

export const upgradeContent = (content: Content, bundled: Bank): Content => {
  const pending = UPGRADES.filter(upgrade => upgrade.to > content.bank.version);
  const raised = pending.reduce(
    (current, upgrade) => upgrade.apply(current, bundled),
    fillWrongOptions(content, bundled)
  );
  return { ...raised, bank: { ...raised.bank, version: Math.max(raised.bank.version, bundled.version) } };
};

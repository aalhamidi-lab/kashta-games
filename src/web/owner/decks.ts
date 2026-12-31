import { COUNTRIES, countryName } from "#content/countries.ts";
import type { Deck } from "#content/edits.ts";
import {
  FEWEST_BALLOONS,
  MAX_BALLOONS,
  MAX_ON_BALLOON,
  MAX_POLL_OPTIONS,
  MAX_SHORT,
  MAX_TASTES,
  MAX_TEXT,
  MAX_TOPIC,
  WRONG_OPTIONS,
  type Bank,
  type Prompt,
} from "#content/schema.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { NEW_DECK_FORMS } from "#web/owner/new-decks.ts";

export type Draft = Record<string, string>;

export interface Row {
  id: string;
  title: string;
  note: string;
  draft: Draft;
}

export interface FieldSpec {
  name: string;
  label: string;
  max: number;
  hint?: string;
  choices?: { value: string; label: string }[];
  isLong?: boolean;
  isOptional?: boolean;
}

export interface DeckForm {
  title: string;
  one: string;
  letter: string;
  fields: FieldSpec[];
  rows: (bank: Bank) => Row[];
  item: (draft: Draft) => Record<string, unknown>;
  // why: short texts come in lists, so a list pasted into an empty form becomes many items at once.
  isOnePerLine?: boolean;
}

const COUNTRY_CHOICES = [...COUNTRIES.values()]
  .map(({ id, name }) => ({ value: id, label: name }))
  .sort((a, b) => a.label.localeCompare(b.label, "ar"));

const numbered = (count: number, name: string) => Array.from({ length: count }, (_, place) => `${name}${place + 1}`);
const WRONG = numbered(WRONG_OPTIONS, "wrong");
const OPTIONS = numbered(MAX_POLL_OPTIONS, "option");
const TASTES = numbered(MAX_TASTES, "option");
const FEWEST_OPTIONS = 2;

const LEVELS: Record<string, string> = { 1: "سهل", 2: "متوسط", 3: "صعب" };

const filled = (draft: Draft, names: string[]) => names.map(name => (draft[name] ?? "").trim()).filter(Boolean);
const spread = (names: string[], values: string[]) =>
  Object.fromEntries(names.map((name, place) => [name, values[place] ?? ""]));

const listed = (text = "") =>
  text
    .split(/[\n،,]/)
    .map(word => word.trim())
    .filter(Boolean);

const wordList = (name: string, label: string): FieldSpec => ({
  name,
  label,
  max: MAX_BALLOONS * (MAX_ON_BALLOON + 2),
  hint: `بين كل كلمة وكلمة فاصلة، من ${arabicNumber(FEWEST_BALLOONS)} إلى ${arabicNumber(MAX_BALLOONS)} كلمة، وأطول وحدة ${arabicNumber(MAX_ON_BALLOON)} حرف`,
  isLong: true,
});

const promptRow = ({ id, text }: Prompt): Row => ({ id, title: text, note: "", draft: { text } });

const promptDeck = (
  title: string,
  one: string,
  letter: string,
  deck: "topics" | "stories" | "wisdom" | "habits" | "hellos" | "openings" | "tales"
): DeckForm => ({
  title,
  one,
  letter,
  fields: [
    { name: "text", label: "النص", max: deck === "habits" || deck === "hellos" ? MAX_SHORT : MAX_TEXT, isLong: true },
  ],
  rows: bank => bank[deck].map(promptRow),
  item: ({ text }) => ({ text }),
  isOnePerLine: true,
});

// what: how each kind of content is listed, filled in and read back. A new kind of content is one more entry here.
const FORMS: Record<Deck, DeckForm> = {
  questions: {
    title: "الأسئلة",
    one: "سؤال",
    letter: "q",
    fields: [
      { name: "category", label: "الفئة", max: MAX_SHORT },
      { name: "text", label: "السؤال", max: MAX_TEXT, isLong: true },
      { name: "answer", label: "الجواب الصح", max: MAX_TEXT },
      ...WRONG.map((name, place) => ({ name, label: `خيار غلط ${arabicNumber(place + 1)}`, max: MAX_TEXT })),
      { name: "reference", label: "المرجع أو التوضيح", max: MAX_TEXT, isLong: true, isOptional: true },
    ],
    rows: ({ questions }) =>
      questions.map(({ id, category, text, answer, wrong, reference }) => ({
        id,
        title: text,
        note: [category, answer].join("، "),
        draft: { category, text, answer, reference, ...spread(WRONG, wrong) },
      })),
    item: draft => ({
      category: draft.category,
      text: draft.text,
      answer: draft.answer,
      wrong: filled(draft, WRONG),
      reference: draft.reference ?? "",
    }),
  },
  places: {
    title: "أسئلة الدول",
    one: "سؤال عن دولة",
    letter: "g",
    fields: [
      { name: "text", label: "السؤال، مثل «وين المغرب؟»", max: MAX_SHORT },
      { name: "country", label: "الدولة اللي هي الجواب", max: MAX_SHORT, choices: COUNTRY_CHOICES },
    ],
    rows: ({ places }) =>
      places.map(({ id, text, country }) => ({
        id,
        title: text,
        note: countryName(country),
        draft: { text, country },
      })),
    item: ({ text, country }) => ({ text, country }),
  },
  topics: promptDeck("المواضيع", "موضوع", "t", "topics"),
  stories: promptDeck("القصص", "قصة", "s", "stories"),
  wisdom: promptDeck("الحكم", "حكمة", "w", "wisdom"),
  habits: promptDeck("جمل «أنا بعد!»", "جملة", "h", "habits"),
  openings: promptDeck("مواقف «ضحّكنا!»", "موقف", "o", "openings"),
  tales: promptDeck("مواضيع «صدق ولا هياط؟»", "موضوع", "y", "tales"),
  hellos: promptDeck("بطاقات «حيّ من جانا»", "بطاقة", "c", "hellos"),
  tastes: {
    title: "أسئلة «تعرّف على ربعك»",
    one: "سؤال",
    letter: "k",
    fields: [
      { name: "text", label: "عن وش السؤال؟ مثل: طلعة نهاية الأسبوع", max: MAX_TOPIC },
      ...TASTES.map((name, place) => ({
        name,
        label: `خيار ${arabicNumber(place + 1)}`,
        max: MAX_TOPIC,
        isOptional: place >= FEWEST_OPTIONS,
      })),
    ],
    rows: ({ tastes }) =>
      tastes.map(({ id, text, options }) => ({
        id,
        title: text,
        note: options.join("، "),
        draft: { text, ...spread(TASTES, options) },
      })),
    item: draft => ({ text: draft.text, options: filled(draft, TASTES) }),
  },
  polls: {
    title: "وش تسوي لو؟",
    one: "موقف",
    letter: "p",
    fields: [
      { name: "text", label: "الموقف", max: MAX_TEXT, isLong: true },
      ...OPTIONS.map((name, place) => ({
        name,
        label: `خيار ${arabicNumber(place + 1)}`,
        max: MAX_TEXT,
        isOptional: place >= FEWEST_OPTIONS,
      })),
    ],
    rows: ({ polls }) =>
      polls.map(({ id, text, options }) => ({
        id,
        title: text,
        note: options.join("، "),
        draft: { text, ...spread(OPTIONS, options) },
      })),
    item: draft => ({ text: draft.text, options: filled(draft, OPTIONS) }),
  },
  words: {
    title: "الكلمات",
    one: "كلمة",
    letter: "c",
    fields: [
      { name: "word", label: "الكلمة", max: MAX_SHORT },
      { name: "hint", label: "التلميح", max: MAX_SHORT },
    ],
    rows: ({ words }) => words.map(({ id, hint, word }) => ({ id, title: word, note: hint, draft: { hint, word } })),
    item: ({ hint, word }) => ({ hint, word }),
  },
  lines: {
    title: "الأبيات",
    one: "بيت",
    letter: "l",
    fields: [
      { name: "first", label: "الشطر الأول", max: MAX_TEXT },
      { name: "second", label: "الشطر الثاني", max: MAX_TEXT },
      { name: "poet", label: "الشاعر", max: MAX_SHORT, isOptional: true },
    ],
    rows: ({ lines }) =>
      lines.map(({ id, halves, poet }) => ({
        id,
        title: halves.join(" … "),
        note: poet,
        draft: { first: halves[0], second: halves[1], poet },
      })),
    item: ({ first, second, poet = "" }) => ({ halves: [first, second], poet }),
  },
  balloons: {
    title: "البالونات",
    one: "موضوع بالونات",
    letter: "b",
    fields: [
      { name: "topic", label: "الموضوع", max: MAX_TOPIC },
      wordList("right", "الكلمات اللي تناسبه"),
      wordList("wrong", "الكلمات اللي ما تناسبه"),
    ],
    rows: ({ balloons }) =>
      balloons.map(({ id, topic, right, wrong }) => ({
        id,
        title: topic,
        note: right.join("، "),
        draft: { topic, right: right.join("، "), wrong: wrong.join("، ") },
      })),
    item: ({ topic, right, wrong }) => ({ topic, right: listed(right), wrong: listed(wrong) }),
  },
  ...NEW_DECK_FORMS,
};

// what: the form of a deck with the level that every item of it carries.
export const formOf = (deck: Deck): DeckForm => {
  const form = FORMS[deck];
  return {
    ...form,
    rows: bank => {
      const levels = new Map(bank[deck].map(({ id, level }) => [id, String(level ?? "")]));
      return form.rows(bank).map(({ id, title, note, draft }) => {
        const level = levels.get(id) ?? "";
        return { id, title, note: [LEVELS[level], note].filter(Boolean).join("، "), draft: { ...draft, level } };
      });
    },
    item: draft => ({ ...form.item(draft), level: Number(draft.level) || null }),
  };
};

export const LEVEL_CHOICES = [
  { value: "", label: "بدون" },
  { value: "1", label: "سهل" },
  { value: "2", label: "متوسط" },
  { value: "3", label: "صعب" },
] as const;

import type { Bank, Content, Level, Settings } from "@/modules/content/content.types";
import { listOf, numberOf, recordOf, textOf, textsOf } from "@/utils/json";

const DEFAULT_TITLE = "ملح اللمّة";
const DEFAULT_SUB = "منافسة ووناسة في جمعاتكم وطلعاتكم";

export const DEFAULT_SETTINGS: Settings = {
  slots: 6,
  dur: 60,
  rtime: 10,
  src: "mix",
  qtime: 30,
  qcount: 10,
  fcount: 10,
  lvl: "all",
  cats: [],
  title: DEFAULT_TITLE,
  sub: DEFAULT_SUB,
};

const SOURCES = ["mix", "img", "txt"] as const;
const LEVEL_FILTERS = ["all", "1", "2", "3"] as const;
const LEVELS: readonly Level[] = [1, 2, 3];

const parseQuestion = (raw: unknown) => {
  const [category, text, answer, wrong, reference, level] = listOf(raw);
  return {
    category: textOf(category),
    text: textOf(text),
    answer: textOf(answer),
    wrong: textsOf(wrong),
    reference: textOf(reference),
    level: LEVELS.find(known => known === numberOf(level, 0)) ?? null,
  };
};

const parsePair = (raw: unknown): [string, string] => {
  const [first, second] = listOf(raw);
  return [textOf(first), textOf(second)];
};

const parsePoll = (raw: unknown) => {
  const [text, options] = listOf(raw);
  return { text: textOf(text), options: textsOf(options) };
};

const parseBank = (raw: Record<string, unknown>): Bank => ({
  version: numberOf(raw.qbank, 0),
  questions: listOf(raw.questions).map(parseQuestion),
  topics: textsOf(raw.topics),
  images: textsOf(raw.images),
  stories: textsOf(raw.stories),
  wisdom: textsOf(raw.wisdom),
  polls: listOf(raw.polls).map(parsePoll),
  words: listOf(raw.words)
    .map(parsePair)
    .map(([hint, word]) => ({ hint, word })),
  lines: listOf(raw.lines)
    .map(parsePair)
    .map(([verse, poet]) => ({ verse, poet })),
});

export const parseSettings = (raw: unknown, fallback: Settings): Settings => {
  const from = recordOf(raw);
  return {
    slots: numberOf(from.slots, fallback.slots),
    dur: numberOf(from.dur, fallback.dur),
    rtime: numberOf(from.rtime, fallback.rtime),
    src: SOURCES.find(source => source === from.src) ?? fallback.src,
    qtime: numberOf(from.qtime, fallback.qtime),
    qcount: numberOf(from.qcount, fallback.qcount),
    fcount: numberOf(from.fcount, fallback.fcount),
    lvl: LEVEL_FILTERS.find(level => level === String(from.lvl)) ?? fallback.lvl,
    cats: Array.isArray(from.cats) ? textsOf(from.cats) : fallback.cats,
    title: textOf(from.title) || fallback.title,
    sub: textOf(from.sub, fallback.sub),
  };
};

export const parseContent = (raw: unknown): Content => {
  const from = recordOf(raw);
  return { bank: parseBank(from), settings: parseSettings(from, DEFAULT_SETTINGS) };
};

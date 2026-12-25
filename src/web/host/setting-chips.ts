import { chosenOrEvery } from "#content/categories.ts";
import type { Segment, Settings, SettingsPatch } from "#game/index.ts";
import { arabicNumber, counted, SECONDS } from "#web/copy/arabic.ts";

type Change = (patch: SettingsPatch) => void;

interface Choice<T> {
  value: T;
  label: string;
}

const seconds = (...values: number[]): Choice<number>[] =>
  values.map(value => ({ value, label: counted(value, SECONDS) }));

const amounts = (...values: number[]): Choice<number>[] => values.map(value => ({ value, label: arabicNumber(value) }));

const TOPICS: Choice<Settings["topics"]>[] = [
  { value: "mix", label: "صور ومواضيع" },
  { value: "images", label: "صور بس" },
  { value: "texts", label: "مواضيع بس" },
];

const LEVELS: Choice<Settings["level"]>[] = [
  { value: null, label: "منوّع" },
  { value: 1, label: "سهل" },
  { value: 2, label: "متوسط" },
  { value: 3, label: "صعب" },
];

interface Row {
  label: string;
  serves: readonly Segment[];
  chips: { key: string; label: string; isOn: boolean; onPress: () => void }[];
}

const group = <T extends string | number | null>(
  label: string,
  serves: readonly Segment[],
  choices: Choice<T>[],
  { current, choose }: { current: T; choose: (value: T) => void }
): Row => ({
  label,
  serves,
  chips: choices.map(({ value, label: text }) => ({
    key: String(value),
    label: text,
    isOn: value === current,
    onPress: () => choose(value),
  })),
});

const toggled = (all: string[], chosen: string[], category: string) => {
  const on = all.filter(name => chosen.includes(name));
  const active = on.length > 0 ? on : all;
  const rest = active.includes(category) ? active.filter(name => name !== category) : [...active, category];
  return rest.length > 0 ? chosenOrEvery(all, rest) : active;
};

// why: these draw from every category and level, and the verses are a category of their own.
const QUIZZES: readonly Segment[] = ["quiz", "fast", "sure"];

const categoryGroup = ({ categories: chosen }: Settings, all: string[], change: Change): Row => {
  const isAll = !all.some(name => chosen.includes(name)) || all.every(name => chosen.includes(name));
  return {
    label: "فئات المسابقة",
    serves: QUIZZES,
    chips: [
      { key: "all", label: "الكل", isOn: isAll, onPress: () => change({ categories: [] }) },
      ...all.map(name => ({
        key: name,
        label: name,
        isOn: !isAll && chosen.includes(name),
        onPress: () => change({ categories: isAll ? [name] : toggled(all, chosen, name) }),
      })),
    ],
  };
};

interface Choices {
  categories: string[];
  removed: Segment[];
}

// what: every setting the host can change with one tap, as long as a segment that it serves is in the game.
export const settingChips = (settings: Settings, { categories, removed }: Choices, change: Change) => {
  const { talkSeconds, rateSeconds, answerSeconds, quizCount, fastCount, topics, level } = settings;
  const isUseful = ({ serves }: Row) => serves.some(segment => !removed.includes(segment));
  const contests = [
    group("وقت كل سؤال", ["quiz", "fast", "sure", "globe", "verse", "poll", "mates"], seconds(20, 30, 45), {
      current: answerSeconds,
      choose: v => change({ answerSeconds: v }),
    }),
    group("أسئلة المسابقة", ["quiz", "verse"], amounts(5, 10, 15, 20), {
      current: quizCount,
      choose: v => change({ quizCount: v }),
    }),
    group("أسئلة «أسرع إجابة»", ["fast"], amounts(5, 10, 15, 20), {
      current: fastCount,
      choose: v => change({ fastCount: v }),
    }),
    group("مستوى الأسئلة", [...QUIZZES, "globe"], LEVELS, { current: level, choose: v => change({ level: v }) }),
    categoryGroup(settings, categories, change),
  ];
  const shares = [
    group("وقت الكلام", ["talk", "story", "wisdom", "kind"], seconds(30, 60, 90), {
      current: talkSeconds,
      choose: v => change({ talkSeconds: v }),
    }),
    group("وقت التقييم", ["poll", "talk", "story", "wisdom"], seconds(10, 15, 20), {
      current: rateSeconds,
      choose: v => change({ rateSeconds: v }),
    }),
    group("«اسحب وسولف» تطلع", ["talk"], TOPICS, { current: topics, choose: v => change({ topics: v }) }),
  ];
  return { warmups: [], contests: contests.filter(isUseful), shares: shares.filter(isUseful) };
};

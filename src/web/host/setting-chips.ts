import { chosenOrEvery } from "#content/categories.ts";
import { LEVELLED, type Segment, type Settings, type SettingsPatch } from "#game/index.ts";
import { arabicNumber, counted, SECONDS } from "#web/copy/arabic.ts";
import { LEVEL_LABEL, LEVELS } from "#web/host/levels.ts";

type Change = (patch: SettingsPatch) => void;

interface Choice<T> {
  value: T;
  label: string;
}

const seconds = (...values: number[]): Choice<number>[] =>
  values.map(value => ({ value, label: counted(value, SECONDS) }));

const amounts = (...values: number[]): Choice<number>[] => values.map(value => ({ value, label: arabicNumber(value) }));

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

// what: the one setting that serves nearly every segment, so it stands above the groups.
export const levelRow = ({ level }: Settings, change: Change) =>
  group(LEVEL_LABEL, LEVELLED, LEVELS, { current: level, choose: v => change({ level: v }) });

// what: every other setting the host can change with one tap, as long as a segment that it serves is in the game.
export const settingChips = (settings: Settings, { categories, removed }: Choices, change: Change) => {
  const { talkSeconds, rateSeconds, answerSeconds, quizCount, fastCount } = settings;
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
    categoryGroup(settings, categories, change),
  ];
  // why: the owner took the choice between pictures and topics away until the site has pictures.
  const shares = [
    group("وقت الكلام", ["talk", "story", "wisdom", "kind"], seconds(30, 60, 90), {
      current: talkSeconds,
      choose: v => change({ talkSeconds: v }),
    }),
    group("وقت التقييم", ["poll", "talk", "story", "wisdom"], seconds(10, 15, 20), {
      current: rateSeconds,
      choose: v => change({ rateSeconds: v }),
    }),
  ];
  return { warmups: [], contests: contests.filter(isUseful), games: [], shares: shares.filter(isUseful) };
};

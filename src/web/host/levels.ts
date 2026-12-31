import { PLAYABLE, type Segment, type Settings } from "#game/index.ts";

type Level = Settings["level"];

export const LEVELS: { value: Level; label: string }[] = [
  { value: null, label: "منوّع" },
  { value: 1, label: "سهل" },
  { value: 2, label: "متوسط" },
  { value: 3, label: "صعب" },
];

export const LEVEL_LABEL = "مستوى الصعوبة";

// what: every segment but a kind word to a friend, which nobody should find hard.
export const LEVELED: readonly Segment[] = PLAYABLE.filter(segment => segment !== "kind");

interface Hints {
  mixed: string;
  easy: string;
  medium: string;
  hard: string;
}

const FOR_ALL = "تناسب الصغار والكبار";
const CLIMBS = "تبدأ سهلة وتصعب";

const KNOWLEDGE: Hints = {
  mixed: "من السهل والصعب، لأعمار مختلفة",
  easy: "يقدر عليها الصغار والكبار",
  medium: "تبي لها شوي معلومات",
  hard: "لأهل الثقافة والاطلاع",
};

const TALK: Hints = {
  mixed: "من كل شي، لأعمار مختلفة",
  easy: FOR_ALL,
  medium: "تبي لها شوي تفكير",
  hard: "للكبار وأهل التجارب",
};

const SPEED: Hints = {
  mixed: "تبدأ هادية وتسرع",
  easy: "على مهلها، تناسب الصغار",
  medium: "أسرع شوي",
  hard: "سريعة، للي يده خفيفة",
};

const HINTS: Partial<Record<Segment, Hints>> = {
  hello: TALK,
  same: TALK,
  mates: TALK,
  poll: TALK,
  talk: TALK,
  story: TALK,
  wisdom: TALK,
  funny: TALK,
  tale: TALK,
  balloons: SPEED,
  whack: SPEED,
  globe: { ...KNOWLEDGE, mixed: CLIMBS },
  verse: { mixed: "تختار من ٤", easy: "تختار من ٣", medium: "تختار من ٥", hard: "تختار من ٦" },
  recall: { mixed: CLIMBS, easy: "صور أقل ووقت أطول", medium: "صور أكثر", hard: "أكثر الصور بأقل وقت" },
  search: { mixed: CLIMBS, easy: "كلمات أقل ووقت أطول", medium: "الكلمات تميل بعد", hard: "الكلمات في كل اتجاه" },
  outsider: { ...KNOWLEDGE, medium: "كلمات تبي لها تفكير", hard: "كلمات تتشابه، وكشفه أصعب" },
  taboo: { ...KNOWLEDGE, medium: "كلمات تبي لها تفكير", hard: "كلمات صعب توصيلها" },
};

const EVENING: Hints = { ...KNOWLEDGE, medium: "تبي لها شوي تفكير" };

// what: what a level changes in a segment, or in a whole evening when there is none.
export const levelHint = (level: Level, segment: Segment | null) => {
  const hints = (segment === null ? EVENING : HINTS[segment]) ?? KNOWLEDGE;
  if (level === null) return hints.mixed;
  return { 1: hints.easy, 2: hints.medium, 3: hints.hard }[level];
};

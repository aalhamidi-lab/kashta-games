import { pickOne, type Random } from "#game/chance.ts";
import {
  BOMBS_PER_ROUND,
  BLUFFS_PER_ROUND,
  CONTESTS,
  DISHES_PER_ROUND,
  FAREWELLS,
  FEWEST_AT_PARTY,
  FUNNIES_PER_ROUND,
  GAMES,
  HUNTS_PER_ROUND,
  isPartyKind,
  PLAYABLE,
  PUZZLES_PER_ROUND,
  SAMES_PER_ROUND,
  SEARCHES_PER_ROUND,
  secondsToTalk,
  SHARES,
} from "#game/rules.ts";
import type { Settings } from "#game/settings.ts";
import type { Game, Segment } from "#game/types.ts";

export type Mood = "calm" | "lively" | "laughs" | "mixed";

export interface Plan {
  done: Segment[];
  rest: Segment[];
}

export const NO_PLAN: Plan = { done: [], rest: [] };
export const LONGEST_PLAN = 30;

// why: here nobody wins by being faster, so the old and the young keep up with each other.
const CALM: ReadonlySet<Segment> = new Set([
  "hello",
  "same",
  "mates",
  "quiz",
  "verse",
  "prophet",
  "word",
  "line",
  "land",
  "search",
  "dial",
  "poll",
  "talk",
  "story",
  "wisdom",
  "kind",
  "titles",
]);
const LIVELY: ReadonlySet<Segment> = new Set([
  "same",
  "mates",
  "fast",
  "dish",
  "sure",
  "globe",
  "balloons",
  "bomb",
  "whack",
  "recall",
  "search",
  "taboo",
  "sketch",
  "titles",
]);
// why: here people play on each other and not on what they know.
const LAUGHS: ReadonlySet<Segment> = new Set([
  "same",
  "mates",
  "whack",
  "bluff",
  "outsider",
  "taboo",
  "sketch",
  "dial",
  "poll",
  "funny",
  "tale",
  "titles",
]);
const OF_MOOD = { calm: CALM, lively: LIVELY, laughs: LAUGHS };

interface Table {
  people: number;
  settings: Settings;
}

type Seconds = (table: Table) => number;

// why: a talk takes its time, a turn to come forward and a rating, and most people stop before the clock does.
const talkSeconds =
  (deck: "talk" | "hello" | "poll"): Seconds =>
  ({ people, settings }) =>
    people * (secondsToTalk(deck, settings) * 0.7 + 25);

const SECONDS: Partial<Record<Segment, Seconds>> = {
  hello: talkSeconds("hello"),
  talk: talkSeconds("talk"),
  story: talkSeconds("talk"),
  wisdom: talkSeconds("talk"),
  kind: talkSeconds("hello"),
  poll: ({ people, settings }) => talkSeconds("poll")({ people, settings }) + people * 20,
  same: () => SAMES_PER_ROUND * 18,
  mates: ({ people }) => people * 28,
  quiz: ({ settings }) => settings.quizCount * 24,
  verse: ({ settings }) => settings.quizCount * 24,
  fast: ({ settings }) => settings.fastCount * 20,
  sure: () => PUZZLES_PER_ROUND * 40,
  globe: () => PUZZLES_PER_ROUND * 35,
  word: () => PUZZLES_PER_ROUND * 40,
  line: () => PUZZLES_PER_ROUND * 45,
  land: () => PUZZLES_PER_ROUND * 35,
  prophet: () => PUZZLES_PER_ROUND * 35,
  recall: () => PUZZLES_PER_ROUND * 35,
  dish: () => DISHES_PER_ROUND * 100,
  search: () => SEARCHES_PER_ROUND * 70,
  balloons: () => HUNTS_PER_ROUND * 45,
  whack: () => HUNTS_PER_ROUND * 45,
  outsider: ({ people }) => 110 + people * 30,
  taboo: ({ people }) => people * 90,
  bomb: () => BOMBS_PER_ROUND * 65,
  bluff: () => BLUFFS_PER_ROUND * 130,
  funny: () => FUNNIES_PER_ROUND * 130,
  tale: ({ people }) => people * 110,
  sketch: ({ people }) => people * 95,
  dial: ({ people }) => people * 95,
  titles: () => 30,
  closing: () => 180,
};

// why: people laugh, argue about the last one and hear how the next is played.
const BETWEEN_SECONDS = 90;

export const minutesOf = (segment: Segment, table: Table) =>
  Math.max(2, Math.round(((SECONDS[segment]?.(table) ?? 120) + BETWEEN_SECONDS) / 60));

export const planMinutes = (segments: readonly Segment[], table: Table) =>
  segments.reduce((total, segment) => total + minutesOf(segment, table), 0);

export const suitsMood = (segment: Segment, mood: Mood) => mood === "mixed" || OF_MOOD[mood].has(segment);

const fits = (segment: Segment, people: number) => {
  if (segment === "bomb" || segment === "titles") return people >= 2;
  return !isPartyKind(segment) || people >= FEWEST_AT_PARTY;
};

interface Wish extends Table {
  minutes: number;
  mood: Mood;
  removed: readonly Segment[];
  random: Random;
}

const choicesFor = ({ mood, people, removed }: Omit<Wish, "minutes">) =>
  PLAYABLE.filter(segment => suitsMood(segment, mood) && fits(segment, people) && !removed.includes(segment));

// why: most of what makes people laugh needs a third, and a crowd takes long over it, so neither fills its time alone.
const fillersFor = (wish: Omit<Wish, "minutes">) =>
  wish.mood === "laughs" ? choicesFor({ ...wish, mood: "lively" }) : [];

// why: an evening that ends much sooner than was asked for would look like a mistake.
export const isMuchShorter = (minutes: number, wanted: number) => minutes < wanted - Math.min(10, wanted / 3);

const OPENERS: ReadonlySet<Segment> = new Set(["hello", "same", "mates"]);
const LONG_EVENING = 45;
// why: after a quarter of an hour nobody has done enough to be given a title for it.
const TITLES_FROM = 30;

interface Mixing {
  picked: Segment[];
  left: number;
}

interface Choices {
  own: Segment[];
  fillers: Segment[];
}

const orAll = (some: Segment[], all: Segment[]) => (some.length > 0 ? some : all);

const KINDS = [CONTESTS, GAMES, SHARES];

// why: laughing takes a game first and two for every one of the rest, and the few calm games would be in every evening.
const weighed = (kind: readonly Segment[], had: number, mood: Mood) => {
  if (kind !== GAMES) return had;
  if (mood === "laughs") return (had - 1) / 2;
  return mood === "calm" ? had + 1 : had;
};

// why: left to chance, an evening could pass without a single game, or without anyone telling a story.
const leastHad = (picked: Segment[], choices: Segment[], mood: Mood) => {
  const kinds = KINDS.map(kind => ({
    open: choices.filter(segment => kind.includes(segment)),
    had: weighed(kind, picked.filter(segment => kind.includes(segment)).length, mood),
  })).filter(({ open }) => open.length > 0);
  const least = Math.min(...kinds.map(({ had }) => had));
  return kinds.filter(({ had }) => had === least).flatMap(({ open }) => open);
};

// why: with fewer to choose from the same one would come up every time.
const ENOUGH_TO_CHOOSE = 3;

// why: after a lively one people want to sit back, and after a calm one they want to be woken up.
const nextFor = (picked: Segment[], all: Segment[], { mood, random }: Wish) => {
  const choices = leastHad(picked, all, mood);
  const last = picked.at(-1);
  const wasCalm = last === undefined || CALM.has(last);
  const others = choices.filter(segment => CALM.has(segment) !== wasCalm);
  return pickOne(mood === "mixed" && others.length >= ENOUGH_TO_CHOOSE ? others : choices, random);
};

// why: one segment and a crowning is no mix, so the first leaves room for another whenever it can.
const withRoom = (open: Segment[], others: Segment[], { left, wish }: { left: number; wish: Wish }) => {
  const isRoomy = (first: Segment) =>
    others.some(other => other !== first && minutesOf(first, wish) + minutesOf(other, wish) <= left);
  return orAll(open.filter(isRoomy), open);
};

const fill = (mixing: Mixing, choices: Choices, wish: Wish): Segment[] => {
  const { picked, left } = mixing;
  const isOpen = (segment: Segment) => !picked.includes(segment) && minutesOf(segment, wish) <= left;
  const own = choices.own.filter(isOpen);
  const fillers = isMuchShorter(wish.minutes - left, wish.minutes) ? choices.fillers.filter(isOpen) : [];
  const open = orAll(own, fillers);
  const next = nextFor(picked, picked.length === 0 ? withRoom(open, [...own, ...fillers], { left, wish }) : open, wish);
  if (next === undefined || picked.length >= LONGEST_PLAN) return picked;
  return fill({ picked: [...picked, next], left: left - minutesOf(next, wish) }, choices, wish);
};

// what: an evening that opens with getting to know each other, goes up and down, and ends with the crowning.
const mixOnce = (wish: Wish): Segment[] => {
  const choices = choicesFor(wish);
  const isLong = wish.minutes >= LONG_EVENING;
  const openers = choices.filter(segment => OPENERS.has(segment) && minutesOf(segment, wish) <= wish.minutes / 4);
  const opener = isLong ? pickOne(openers, wish.random) : undefined;
  const farewell: Segment[] = isLong && wish.mood === "calm" && choices.includes("kind") ? ["kind"] : [];
  const titles: Segment[] = wish.minutes >= TITLES_FROM && choices.includes("titles") ? ["titles"] : [];
  const ending: Segment[] = [...farewell, ...titles, "closing"];
  const first = opener === undefined ? [] : [opener];
  const left = wish.minutes - planMinutes([...first, ...ending], wish);
  const isMiddle = (segment: Segment) => !OPENERS.has(segment) && !FAREWELLS.includes(segment);
  const middle = { own: choices.filter(isMiddle), fillers: fillersFor(wish).filter(isMiddle) };
  const picked = fill({ picked: first, left }, middle, wish);
  return [...picked, ...ending];
};

const TRIES = 20;

// why: whoever asks for another mix wants something else in it, even when only the same few suit their time.
export const mixEvening = (wish: Wish, before: readonly Segment[] = []): Segment[] => {
  const hasNews = (evening: Segment[]) => before.length === 0 || evening.some(segment => !before.includes(segment));
  const other = Array.from({ length: TRIES }, () => mixOnce(wish)).find(hasNews);
  if (other !== undefined) return other;
  // why: one that they had makes room for a new one, as long as the evening does not lose by it.
  const without = before
    .filter(segment => segment !== "closing")
    .map(old => mixOnce({ ...wish, removed: [...wish.removed, old] }))
    .filter(evening => hasNews(evening) && evening.length >= before.length);
  return pickOne(without, wish.random) ?? mixOnce(wish);
};

export const swapFor = (segment: Segment, plan: readonly Segment[], wish: Omit<Wish, "minutes">) => {
  // why: nobody gets to know each other in the middle of an evening, or says farewell there.
  const isAtEdge = (other: Segment) => FAREWELLS.includes(other) || (OPENERS.has(other) && !OPENERS.has(segment));
  const isFree = (other: Segment) => other !== segment && !isAtEdge(other) && !plan.includes(other);
  const free = orAll(choicesFor(wish).filter(isFree), fillersFor(wish).filter(isFree));
  const wanted = minutesOf(segment, wish);
  const alike = free.filter(other => Math.abs(minutesOf(other, wish) - wanted) <= 2);
  return pickOne(orAll(alike, free), wish.random) ?? null;
};

// what: the evening's list goes on by itself, whichever way the host got to a segment.
export const withStep = (game: Game, segment: Segment): Game => {
  const { done, rest } = game.plan;
  if (!rest.includes(segment)) return game;
  const place = rest.indexOf(segment);
  return { ...game, plan: { done: [...done, segment], rest: rest.filter((_, at) => at !== place) } };
};

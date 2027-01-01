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

export type Mood = "calm" | "lively" | "games" | "mixed";

export interface Plan {
  done: Segment[];
  rest: Segment[];
}

export const NO_PLAN: Plan = { done: [], rest: [] };
export const LONGEST_PLAN = 30;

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
  "poll",
  "talk",
  "story",
  "wisdom",
  "tale",
  "search",
  "sketch",
  "dial",
  "kind",
  "titles",
]);
const LIVELY: ReadonlySet<Segment> = new Set([
  "same",
  "mates",
  "fast",
  "dish",
  "sure",
  "balloons",
  "whack",
  "globe",
  "recall",
  "search",
  "outsider",
  "taboo",
  "bomb",
  "bluff",
  "poll",
  "funny",
  "tale",
  "sketch",
  "dial",
  "titles",
]);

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

const suits = (segment: Segment, mood: Mood) => {
  if (mood === "calm") return CALM.has(segment);
  return mood === "mixed" || LIVELY.has(segment) || (mood === "games" && GAMES.includes(segment));
};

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
  PLAYABLE.filter(segment => suits(segment, mood) && fits(segment, people) && !removed.includes(segment));

const OPENERS: ReadonlySet<Segment> = new Set(["hello", "same", "mates"]);
const LONG_EVENING = 45;
// why: after a quarter of an hour nobody has done enough to be given a title for it.
const TITLES_FROM = 30;

interface Mixing {
  picked: Segment[];
  left: number;
}

const orAll = (some: Segment[], all: Segment[]) => (some.length > 0 ? some : all);

// why: those that ask for games want one each time, and get something else only when no game is left.
const gamesFirst = (choices: Segment[], mood: Mood) =>
  mood === "games"
    ? orAll(
        choices.filter(segment => GAMES.includes(segment)),
        choices
      )
    : choices;

const KINDS = [CONTESTS, GAMES, SHARES];

// why: left to chance, an evening could pass without a single game, or without anyone telling a story.
const leastHad = (picked: Segment[], choices: Segment[]) => {
  const kinds = KINDS.map(kind => ({
    open: choices.filter(segment => kind.includes(segment)),
    had: picked.filter(segment => kind.includes(segment)).length,
  })).filter(({ open }) => open.length > 0);
  const least = Math.min(...kinds.map(({ had }) => had));
  return kinds.filter(({ had }) => had === least).flatMap(({ open }) => open);
};

// why: after a lively one people want to sit back, and after a calm one they want to be woken up.
const nextFor = (picked: Segment[], all: Segment[], { mood, random }: Wish) => {
  const choices = mood === "games" ? gamesFirst(all, mood) : leastHad(picked, all);
  const last = picked.at(-1);
  const wasLively = last !== undefined && LIVELY.has(last);
  return pickOne(
    orAll(
      choices.filter(segment => LIVELY.has(segment) !== wasLively),
      choices
    ),
    random
  );
};

// why: one segment and a crowning is no mix, so the first leaves room for another whenever it can.
const withRoom = (open: Segment[], left: number, wish: Wish) => {
  const isRoomy = (first: Segment) =>
    open.some(other => other !== first && minutesOf(first, wish) + minutesOf(other, wish) <= left);
  return orAll(open.filter(isRoomy), open);
};

const fill = (mixing: Mixing, choices: Segment[], wish: Wish): Segment[] => {
  const { picked, left } = mixing;
  const open = choices.filter(segment => !picked.includes(segment) && minutesOf(segment, wish) <= left);
  const next = nextFor(picked, picked.length === 0 ? withRoom(open, left, wish) : open, wish);
  if (next === undefined || picked.length >= LONGEST_PLAN) return picked;
  return fill({ picked: [...picked, next], left: left - minutesOf(next, wish) }, choices, wish);
};

// what: an evening that opens with getting to know each other, goes up and down, and ends with the crowning.
export const mixEvening = (wish: Wish): Segment[] => {
  const choices = choicesFor(wish);
  const isLong = wish.minutes >= LONG_EVENING;
  const openers = choices.filter(segment => OPENERS.has(segment) && minutesOf(segment, wish) <= wish.minutes / 4);
  const opener = isLong ? pickOne(openers, wish.random) : undefined;
  const farewell: Segment[] = isLong && wish.mood === "calm" && choices.includes("kind") ? ["kind"] : [];
  const titles: Segment[] = wish.minutes >= TITLES_FROM && choices.includes("titles") ? ["titles"] : [];
  const ending: Segment[] = [...farewell, ...titles, "closing"];
  const first = opener === undefined ? [] : [opener];
  const left = wish.minutes - planMinutes([...first, ...ending], wish);
  const middle = choices.filter(segment => !OPENERS.has(segment) && !FAREWELLS.includes(segment));
  const picked = fill({ picked: first, left }, middle, wish);
  return [...picked, ...ending];
};

export const swapFor = (segment: Segment, plan: readonly Segment[], wish: Omit<Wish, "minutes">) => {
  // why: nobody gets to know each other in the middle of an evening, or says farewell there.
  const isAtEdge = (other: Segment) => FAREWELLS.includes(other) || (OPENERS.has(other) && !OPENERS.has(segment));
  const isFree = (other: Segment) => other !== segment && !isAtEdge(other) && !plan.includes(other);
  const free = gamesFirst(choicesFor(wish).filter(isFree), wish.mood);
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

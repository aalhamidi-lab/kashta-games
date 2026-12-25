import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { RECALL_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, RecallAsk } from "#game/types.ts";

const PICK_SECONDS = 25;

// what: how many pictures there are to remember, and for how long, as the round goes on and gets harder.
const LEVELS = [
  { count: 6, lookMs: 10_000 },
  { count: 6, lookMs: 10_000 },
  { count: 7, lookMs: 8000 },
  { count: 7, lookMs: 8000 },
  { count: 8, lookMs: 7000 },
] as const;

export const levelFor = (no: number) => LEVELS[Math.min(no, LEVELS.length - 1)] ?? LEVELS[0];

export const newRecall = (game: Game, no: number, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.sights, used: game.used.sights, random });
  if (drawn === null) return null;

  const { topic, items } = drawn.item;
  const { count, lookMs } = levelFor(no);
  const mixed = shuffle(items, random);
  const looked = mixed.slice(0, count);
  const options = shuffle(mixed.slice(0, count * 2), random);
  return {
    used: { ...game.used, sights: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "recall",
      id: newId(),
      topic,
      step: "looking",
      lookMs,
      looked,
      options,
      seen: looked.map(item => options.indexOf(item)),
      picks: {},
    },
    seconds: PICK_SECONDS,
  };
};

export const recallScore = ({ seen }: Pick<RecallAsk, "seen">, picked: number[]) => {
  const right = picked.filter(option => seen.includes(option)).length;
  return Math.max(0, (right - (picked.length - right)) * RECALL_POINTS);
};

export const recallAwards = (ask: RecallAsk): Award[] =>
  Object.entries(ask.picks)
    .map(([person, { options }]) => ({ person, points: recallScore(ask, options) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points);

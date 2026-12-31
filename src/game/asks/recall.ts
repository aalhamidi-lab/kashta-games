import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { stepOf, type Ladder, type Level } from "#game/ladder.ts";
import { RECALL_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, RecallAsk } from "#game/types.ts";

const PICK_SECONDS = 25;

interface Look {
  count: number;
  lookMs: number;
}

// what: how many pictures there are to remember, and for how long, as the round goes on and gets harder.
const LOOKS: Ladder<Look> = {
  mixed: [
    { count: 6, lookMs: 10_000 },
    { count: 6, lookMs: 10_000 },
    { count: 7, lookMs: 8000 },
    { count: 7, lookMs: 8000 },
    { count: 8, lookMs: 7000 },
  ],
  easy: [
    { count: 5, lookMs: 12_000 },
    { count: 5, lookMs: 12_000 },
    { count: 5, lookMs: 10_000 },
    { count: 6, lookMs: 12_000 },
  ],
  medium: [
    { count: 6, lookMs: 9000 },
    { count: 7, lookMs: 9000 },
    { count: 7, lookMs: 8000 },
  ],
  hard: [
    { count: 8, lookMs: 7000 },
    { count: 8, lookMs: 6000 },
    { count: 8, lookMs: 5000 },
  ],
};

export const lookFor = (level: Level, no: number) => stepOf(LOOKS, level, no);

export const newRecall = (game: Game, no: number, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.sights, used: game.used.sights, level: game.settings.level, random });
  if (drawn === null) return null;

  const { topic, items } = drawn.item;
  const { count, lookMs } = lookFor(game.settings.level, no);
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

import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle, type Random } from "#game/chance.ts";
import { FULL_POINTS, LATER_LINE_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, LineAsk } from "#game/types.ts";

const MAX_SECONDS = 120;
const BASE_SECONDS = 25;
const SECONDS_PER_WORD = 4;
const MAX_SHUFFLES = 6;

export const wordsOf = (halves: [string, string]) => halves.join(" ").split(/\s+/).filter(Boolean);

const outOfOrder = (words: string[], random: Random, left = MAX_SHUFFLES): string[] => {
  const mixed = shuffle(words, random);
  const isSame = mixed.join(" ") === words.join(" ");
  if (isSame && left > 1) return outOfOrder(words, random, left - 1);
  return isSame ? [...words].reverse() : mixed;
};

export const newLine = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.lines, used: game.used.lines, random });
  if (drawn === null) return null;

  const { halves, poet } = drawn.item;
  const words = wordsOf(halves);
  return {
    used: { ...game.used, lines: drawn.used },
    ask: { ...UNTIMED, kind: "line", id: newId(), halves, poet, tiles: outOfOrder(words, random), tried: {} },
    seconds: Math.min(MAX_SECONDS, BASE_SECONDS + words.length * SECONDS_PER_WORD),
  };
};

const isEveryTileOnce = (order: number[], count: number) =>
  order.length === count && new Set(order).size === count && order.every(tile => tile < count);

// why: a line may repeat a word, so the words are compared in order and not the tiles themselves.
export const isInOrder = ({ halves, tiles }: LineAsk, order: number[]) =>
  isEveryTileOnce(order, tiles.length) && order.map(tile => tiles[tile]).join(" ") === wordsOf(halves).join(" ");

export const lineAwards = ({ tried }: LineAsk): Award[] =>
  Object.entries(tried)
    .filter(([, { isRight }]) => isRight)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person], place) => ({ person, points: place === 0 ? FULL_POINTS : LATER_LINE_POINTS }));

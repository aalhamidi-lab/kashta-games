import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle, type Random } from "#game/chance.ts";
import { FULL_POINTS, LATER_LINE_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, LandAsk } from "#game/types.ts";

const MAX_SECONDS = 60;
const BASE_SECONDS = 15;
const SECONDS_PER_LETTER = 3;
const MAX_SHUFFLES = 6;

// what: the letters of a place, without its spaces, in the order they are written.
export const lettersOf = (place: string) => Array.from(place).filter(letter => letter.trim() !== "");

const outOfOrder = (letters: string[], random: Random, left = MAX_SHUFFLES): string[] => {
  const mixed = shuffle(letters, random);
  const isSame = mixed.join("") === letters.join("");
  if (isSame && left > 1) return outOfOrder(letters, random, left - 1);
  return isSame ? [...letters].reverse() : mixed;
};

export const newLand = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.towns, used: game.used.towns, level: game.settings.level, random });
  if (drawn === null) return null;

  const { place, hint } = drawn.item;
  const letters = lettersOf(place);
  return {
    used: { ...game.used, towns: drawn.used },
    ask: { ...UNTIMED, kind: "land", id: newId(), place, hint, tiles: outOfOrder(letters, random), tried: {} },
    seconds: Math.min(MAX_SECONDS, BASE_SECONDS + letters.length * SECONDS_PER_LETTER),
  };
};

const isEveryTileOnce = (order: number[], count: number) =>
  order.length === count && new Set(order).size === count && order.every(tile => tile < count);

// why: a place may repeat a letter, so the letters are compared in order and not the tiles themselves.
export const isPlaceInOrder = ({ place, tiles }: LandAsk, order: number[]) =>
  isEveryTileOnce(order, tiles.length) && order.map(tile => tiles[tile]).join("") === lettersOf(place).join("");

// what: how many letters each word of the place has, so that a place of two words shows as two.
export const wordLengths = (place: string) =>
  place
    .split(/\s+/)
    .filter(Boolean)
    .map(word => lettersOf(word).length);

export const landAwards = ({ tried }: LandAsk): Award[] =>
  Object.entries(tried)
    .filter(([, { isRight }]) => isRight)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person], place) => ({ person, points: place === 0 ? FULL_POINTS : LATER_LINE_POINTS }));

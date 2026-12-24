import { areClose, isCountry } from "#content/countries.ts";
import type { Bank, Place } from "#content/schema.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh } from "#game/chance.ts";
import { FULL_POINTS, NEAR_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, GlobeAsk } from "#game/types.ts";

const LEAST_SECONDS = 20;

const EASIEST = 1;
const HARDEST = 3;
const UNGRADED = 2;
const LADDER = [1, 1, 2, 2, 3];

// why: on one phone everybody has to get the same level, so there it climbs with each round and not with each question.
const levelInTurns = ({ stage }: Game) => {
  if (stage?.kind !== "round" || stage.ask.kind !== "globe") return EASIEST;
  return stage.isOver ? Math.min(HARDEST, stage.ask.level + 1) : stage.ask.level;
};

interface Slot {
  no: number;
  player: string | null;
}

const levelFor = (game: Game, { no, player }: Slot) =>
  game.settings.level ?? (player === null ? (LADDER[no] ?? HARDEST) : levelInTurns(game));

// why: whoever just found Egypt knows where the pyramids are, so a country comes back only when its level has no other.
const drawPlace = (used: string[], level: number, places: Bank["places"], random: Context["random"]) => {
  const asked = new Set(places.filter(({ id }) => used.includes(id)).map(({ country }) => country));
  const isFit = (place: Place) => (place.level ?? UNGRADED) === level;
  const hasNew = places.some(place => isFit(place) && !asked.has(place.country));
  const prefer = (place: Place) => isFit(place) && !(hasNew && asked.has(place.country));
  return drawFresh({ items: places, used, prefer, random });
};

export const newGlobe = (game: Game, slot: Slot, { bank, random, newId }: Context): NewAsk | null => {
  const level = levelFor(game, slot);
  const drawn = drawPlace(game.used.places, level, bank.places, random);
  if (drawn === null) return null;

  const { text, country } = drawn.item;
  const { player } = slot;
  return {
    used: { ...game.used, places: drawn.used },
    ask: { ...UNTIMED, kind: "globe", id: newId(), text, country, level, player, picks: {} },
    // why: finding a country takes turning and coming closer, and that is more than pressing an option.
    seconds: Math.max(LEAST_SECONDS, game.settings.answerSeconds),
  };
};

export const placeWorth = ({ country }: GlobeAsk, picked: string) => {
  if (picked === country) return FULL_POINTS;
  return areClose(picked, country) ? NEAR_POINTS : 0;
};

export const globeAwards = (ask: GlobeAsk): Award[] =>
  Object.entries(ask.picks)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person, { country }]) => ({ person, points: placeWorth(ask, country) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points);

// what: the question with one more answer in it, or null for a country that is not on the globe.
export const withPick = (ask: GlobeAsk, person: string, pick: GlobeAsk["picks"][string]): GlobeAsk | null =>
  isCountry(pick.country) ? { ...ask, picks: { ...ask.picks, [person]: pick } } : null;

import type { Settings } from "@/modules/content";
import type { Game, Seat } from "@/modules/game/game.types";

export const newGame = (): Game => ({
  mode: "idle",
  roster: [],
  devs: 0,
  manual: [],
  turn: 0,
  talk: null,
  quiz: null,
  fast: null,
  puz: null,
  usedZ: [],
  usedQ: [],
  usedT: [],
  usedI: [],
  usedS: [],
  usedW: [],
  usedK: [],
  usedP: [],
  scores: {},
  hist: [],
  ts: 0,
});

export const restartGame = ({ slots, title, sub }: Settings): Game => ({ ...newGame(), slots, title, sub });

const sameNames = (a: string[], b: string[]) => a.length === b.length && a.every((name, index) => name === b[index]);

const hasSamePlayers = (a: Game, b: Game) =>
  sameNames(a.roster, b.roster) && sameNames(a.manual, b.manual) && a.devs === b.devs;

const hasSameLabels = (a: Game, b: Game) => a.slots === b.slots && a.title === b.title && a.sub === b.sub;

export const reseated = (game: Game, seats: Seat[], { slots, title, sub }: Settings): Game | null => {
  const next = {
    ...game,
    roster: seats.map(seat => seat.name),
    manual: seats.filter(seat => seat.manual).map(seat => seat.name),
    devs: seats.filter(seat => !seat.manual).length,
    slots,
    title,
    sub,
  };
  return hasSamePlayers(game, next) && hasSameLabels(game, next) ? null : next;
};

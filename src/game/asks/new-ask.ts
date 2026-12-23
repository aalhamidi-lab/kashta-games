import type { Ask, Game } from "#game/types.ts";

export interface NewAsk {
  used: Game["used"];
  ask: Ask;
  seconds: number;
}

export const UNTIMED = {
  opensAt: 0,
  endsAt: 0,
  closedAt: null,
  revealsAt: null,
  isRevealed: false,
  nextAt: null,
  awards: [],
};

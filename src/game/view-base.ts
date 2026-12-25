import { isDone, playersOf } from "#game/players.ts";
import type { Ask, Award, Context, Game } from "#game/types.ts";

export interface AskViewBase {
  id: string;
  opensAt: number;
  endsAt: number;
  isClosing: boolean;
  isRevealed: boolean;
  nextAt: number | null;
  awards: Award[];
  done: string[];
  waiting: string[];
}

// what: the part of a question that every phone gets, whatever kind it is.
export const askBase = (game: Game, ask: Ask, context: Context): AskViewBase => ({
  id: ask.id,
  opensAt: ask.opensAt,
  endsAt: ask.endsAt,
  isClosing: ask.closedAt !== null && !ask.isRevealed,
  isRevealed: ask.isRevealed,
  nextAt: ask.nextAt,
  awards: [...ask.awards, ...game.ledger.filter(byHand => byHand.ask === ask.id)],
  done: game.people.filter(({ id }) => isDone(ask, id)).map(({ id }) => id),
  waiting: playersOf(game, ask, context)
    .filter(({ id }) => !isDone(ask, id))
    .map(({ id }) => id),
});

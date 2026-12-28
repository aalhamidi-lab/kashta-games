import { stepClosing } from "#game/closing.ts";
import { outsiderWake, stepOutsider } from "#game/outsider.ts";
import { roundWake, stepRound } from "#game/round-clock.ts";
import { stepTaboo, tabooWake } from "#game/taboo.ts";
import { stepTurn, turnWake } from "#game/talk.ts";
import type { Context, Game } from "#game/types.ts";

const MOST_STEPS = 20;

const step = (game: Game, context: Context): Game => {
  const { stage } = game;
  switch (stage?.kind) {
    case "turn":
      return stepTurn(game, stage, context);
    case "round":
      return stepRound(game, stage, context);
    case "closing":
      return stepClosing(game, stage, context);
    case "outsider":
      return stepOutsider(game, stage, context);
    case "taboo":
      return stepTaboo(game, stage, context);
    default:
      return game;
  }
};

// what: moves the game to where it should be at this moment. Running it twice changes nothing.
export const advance = (game: Game, context: Context, left = MOST_STEPS): Game => {
  const next = step(game, context);
  return next === game || left === 0 ? next : advance(next, context, left - 1);
};

// what: the next moment at which something happens by itself.
export const nextWake = ({ stage }: Game) => {
  switch (stage?.kind) {
    case "turn":
      return turnWake(stage);
    case "round":
      return roundWake(stage);
    case "outsider":
      return outsiderWake(stage);
    case "taboo":
      return tabooWake(stage);
    default:
      return null;
  }
};

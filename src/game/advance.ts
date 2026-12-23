import { roundWake, stepRound } from "#game/answers.ts";
import { stepTurn, turnWake } from "#game/talk.ts";
import type { Context, Game } from "#game/types.ts";

const MOST_STEPS = 20;

const step = (game: Game, context: Context): Game => {
  const { stage } = game;
  if (stage === null) return game;
  return stage.kind === "turn" ? stepTurn(game, stage, context) : stepRound(game, stage, context);
};

// what: moves the game to where it should be at this moment. Running it twice changes nothing.
export const advance = (game: Game, context: Context, left = MOST_STEPS): Game => {
  const next = step(game, context);
  return next === game || left === 0 ? next : advance(next, context, left - 1);
};

// what: the next moment at which something happens by itself.
export const nextWake = ({ stage }: Game) => {
  if (stage === null) return null;
  return stage.kind === "turn" ? turnWake(stage) : roundWake(stage);
};

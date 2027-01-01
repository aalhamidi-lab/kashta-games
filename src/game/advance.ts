import { stepClosing } from "#game/closing.ts";
import { noteDeeds } from "#game/deeds.ts";
import { welcomeBack } from "#game/excused.ts";
import { settleLaps } from "#game/lap.ts";
import { isPartyStage, partyWake, stepParty } from "#game/party-stage.ts";
import { roundWake, stepRound } from "#game/round-clock.ts";
import { stepTurn, turnWake } from "#game/talk.ts";
import { stepTitles } from "#game/titles.ts";
import type { Context, Game } from "#game/types.ts";

const MOST_STEPS = 20;

const step = (game: Game, context: Context): Game => {
  const { stage } = game;
  if (isPartyStage(stage)) return stepParty(game, stage, context);
  switch (stage?.kind) {
    case "turn":
      return stepTurn(game, stage, context);
    case "round":
      return stepRound(game, stage, context);
    case "closing":
      return stepClosing(game, stage, context);
    case "titles":
      return stepTitles(game, stage, context);
    default:
      return game;
  }
};

// what: moves the game to where it should be at this moment. Running it twice changes nothing.
export const advance = (game: Game, context: Context, left = MOST_STEPS): Game => {
  const next = settleLaps(welcomeBack(noteDeeds(game, step(game, context), context.now), context));
  return next === game || left === 0 ? next : advance(next, context, left - 1);
};

// what: the next moment at which something happens by itself.
export const nextWake = ({ stage }: Game) => {
  if (isPartyStage(stage)) return partyWake(stage);
  switch (stage?.kind) {
    case "turn":
      return turnWake(stage);
    case "round":
      return roundWake(stage);
    case "titles":
      return stage.isOut ? null : stage.endsAt;
    default:
      return null;
  }
};

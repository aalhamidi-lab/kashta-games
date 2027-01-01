import { isPartyStage, stopParty } from "#game/party-stage.ts";
import type { Game } from "#game/types.ts";
import { cutTurn } from "#game/whose-turn.ts";

// why: whoever is in the middle of their turn when the host goes somewhere else gets it back.
export const leaveStage = (game: Game): Game => {
  const { stage } = game;
  if (stage?.kind === "turn") return cutTurn(game, stage);
  return isPartyStage(stage) ? stopParty(game, stage) : game;
};

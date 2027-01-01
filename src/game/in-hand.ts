import { playsFor } from "#game/party-rights.ts";
import { personOn } from "#game/people.ts";
import type { Actor, Context, Game } from "#game/types.ts";

// what: a turn with a secret on one phone. The holder is a host's phone that is in the hand of whoever has the turn.
export interface SecretTurn {
  person: string;
  isReady: boolean;
  isSecretOut: boolean;
  holder: string | null;
}

// why: a host may be guessing, so when the phone with the secret is lost, theirs shows nothing before it is handed over.
export const holdsSecret = (game: Game, turn: SecretTurn, actor: Actor, context: Context) =>
  playsFor(game, actor, turn.person, context) &&
  (turn.isReady || turn.holder === actor.device || personOn(game, actor.device)?.id === turn.person);

export const mustTakeSecret = (game: Game, turn: SecretTurn, actor: Actor, context: Context) => {
  const isHeld = turn.holder !== null && context.present.has(turn.holder);
  if (turn.isReady || turn.isSecretOut || isHeld) return false;
  return playsFor(game, actor, turn.person, context) && !holdsSecret(game, turn, actor, context);
};

// what: the phone that is in their hand although it is not theirs, or null on their own.
export const handFor = (game: Game, person: string, device: string) =>
  personOn(game, device)?.id === person ? null : device;

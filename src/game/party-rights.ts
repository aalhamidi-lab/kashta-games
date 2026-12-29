import type { PartyCommand } from "#game/commands.ts";
import { personOn, phonesHere } from "#game/people.ts";
import type { Actor, Context, Game, Outcome } from "#game/types.ts";

// what: whether this phone plays for that person: it is their own, or a host's while theirs is not here.
export const playsFor = (game: Game, { device, isHost }: Actor, person: string, context: Context) => {
  if (personOn(game, device)?.id === person) return true;
  return isHost && !phonesHere(game, context).some(({ id }) => id === person);
};

export interface Move {
  actor: Actor;
  command: PartyCommand;
}

export const allowed = (isAllowed: boolean, move: () => Outcome): Outcome => (isAllowed ? move() : "notYourTurn");
export const byHost = ({ actor }: Move, move: () => Outcome): Outcome => (actor.isHost ? move() : "notHost");
export const onTime = (isOnTime: boolean, move: () => Outcome): Outcome => (isOnTime ? move() : "movedOn");

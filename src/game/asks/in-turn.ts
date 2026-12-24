import { shuffle } from "#game/chance.ts";
import { atTable, phonesHere } from "#game/people.ts";
import { takesTurns } from "#game/rules.ts";
import type { Ask, BalloonsAsk, Context, Game, GlobeAsk, RoundKind } from "#game/types.ts";

type TurnAsk = BalloonsAsk | GlobeAsk;

// why: these need a finger each, so when only one phone is here it goes around.
export const needsFingers = (segment: RoundKind) => segment === "balloons" || segment === "globe";

export const isHandedAround = (ask: Ask): ask is TurnAsk & { player: string } => "player" in ask && ask.player !== null;

// what: who plays in turn on the one phone there is, in a new order every round. With more phones, nobody has to.
export const turnsOnOnePhone = (game: Game, context: Context) => {
  const people = atTable(game).map(({ id }) => id);
  return takesTurns(people.length, phonesHere(game, context).length) ? shuffle(people, context.random) : [];
};

import { shuffle } from "#game/chance.ts";
import { atTable, phonesHere, withoutPhone } from "#game/people.ts";
import { takesTurns } from "#game/rules.ts";
import type { Ask, Context, Game, GlobeAsk, HuntAsk, Round, SearchAsk, SureAsk } from "#game/types.ts";

type TurnAsk = HuntAsk | GlobeAsk | SureAsk | SearchAsk;

export const isHandedAround = (ask: Ask): ask is TurnAsk & { player: string } => "player" in ask && ask.player !== null;

export interface Slot {
  no: number;
  player: string | null;
  // what: whether others get the same after this one, and it has to be as hard for them.
  isTurn: boolean;
}

const aroundOnePhone = (game: Game, context: Context) =>
  takesTurns(withoutPhone(game).length, phonesHere(game, context).length) ? atTable(game).map(({ id }) => id) : [];

// what: who plays in turn on the one phone there is, in a new order every round. With more phones, nobody has to.
export const turnsOnOnePhone = (game: Game, context: Context) => {
  const people = aroundOnePhone(game, context);
  // why: somebody who plays alone has nobody to hand the phone to, and gets a whole round instead.
  return people.length > 1 ? shuffle(people, context.random) : [];
};

export const slotFor = (game: Game, { no, queue }: Pick<Round, "no" | "queue">, context: Context): Slot => {
  const [next] = queue;
  const people = aroundOnePhone(game, context);
  const alone = people.length === 1 ? people[0] : undefined;
  return { no, player: next ?? alone ?? null, isTurn: next !== undefined };
};

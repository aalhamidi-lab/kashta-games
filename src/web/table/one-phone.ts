import { takesTurns, type GameView } from "#game/index.ts";

type Table = Pick<GameView, "people">;

const atTable = ({ people }: Table) => people.filter(({ isGone }) => !isGone);

// what: whether the one phone that is here also has to serve people who have none.
export const isOnOnePhone = (view: Table) => {
  const people = atTable(view);
  return takesTurns(people.length, people.filter(({ isHere }) => isHere).length);
};

// what: how many turns the next balloons will take, or none when everyone pops at once.
export const turnsToCome = (view: Table) => (isOnOnePhone(view) ? atTable(view).length : 0);

// why: the host's phone plays for whoever has none, so on the host's own turn too it may still be in another hand.
export const isPassedAround = (view: Pick<GameView, "people" | "isHost">) =>
  view.isHost && atTable(view).some(({ isHere }) => !isHere);

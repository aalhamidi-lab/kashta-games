import { hasBoards, takesTurns, type GameView, type Segment } from "#game/index.ts";

type Table = Pick<GameView, "people">;

const atTable = ({ people }: Table) => people.filter(({ isGone }) => !isGone);

// what: whether the one phone that is here also has to serve people who have none.
export const isOnOnePhone = (view: Table) => {
  const people = atTable(view);
  const without = people.filter(({ hasPhone }) => !hasPhone).length;
  return takesTurns(without, people.filter(({ isHere }) => isHere).length);
};

// why: they play on the phone of the host after the others have played on their own, and that is told beforehand.
export const withGuests = (segment: Segment, view: Table) =>
  hasBoards(segment) && !isOnOnePhone(view) && atTable(view).some(({ hasPhone }) => !hasPhone);

export const isAlone = (view: Table) => atTable(view).length === 1;

// what: how many turns the next round will take, or none when everyone plays at once or somebody plays alone.
export const turnsToCome = (view: Table) => (isOnOnePhone(view) && !isAlone(view) ? atTable(view).length : 0);

// why: the host's phone plays for whoever has none, so on the host's own turn too it may still be in another hand.
export const isPassedAround = (view: Pick<GameView, "people" | "isHost">) =>
  view.isHost && atTable(view).some(({ isHere }) => !isHere);

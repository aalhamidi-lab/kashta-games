import { takesTurns, type BalloonsView, type GameView } from "#game/index.ts";

const atTable = ({ people }: Pick<GameView, "people">) => people.filter(({ isGone }) => !isGone);

// what: how many turns the next balloons will take on the one phone that is here, or none when everyone pops at once.
export const turnsToCome = (view: Pick<GameView, "people">) => {
  const people = atTable(view);
  return takesTurns(people.length, people.filter(({ isHere }) => isHere).length) ? people.length : 0;
};

// why: the host's phone plays for whoever has none, so on the host's own turn too it may still be in another hand.
export const isPassedAround = (view: Pick<GameView, "people" | "isHost">) =>
  view.isHost && atTable(view).some(({ isHere }) => !isHere);

// what: how this screen calls whoever plays next, and whether the phone in hand has to go to them.
export const turnCall = ({ player, canPop }: BalloonsView, view: Pick<GameView, "people" | "isHost" | "me">) => {
  const person = view.people.find(({ id }) => id === player);
  if (person === undefined) return null;
  const isMine = person.id === view.me && !isPassedAround(view);
  return {
    face: person.face,
    title: isMine ? "دورك!" : `الدور على ${person.name}`,
    isPassedOn: canPop && !isMine,
  };
};

import type { BalloonsView, GameView } from "#game/index.ts";
import { isPassedAround } from "#web/table/one-phone.ts";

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

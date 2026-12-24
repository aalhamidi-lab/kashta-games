import type { AskView, GameView } from "#game/index.ts";
import { isPassedAround } from "#web/table/one-phone.ts";

export interface TurnAsk {
  player: string | null;
  canPlay: boolean;
}

// what: the one person that this question is for, when one phone goes around.
export const playerOf = (ask: AskView) => ("player" in ask ? ask.player : null);

// what: how this screen calls whoever plays next, and whether the phone in hand has to go to them.
export const turnCall = ({ player, canPlay }: TurnAsk, view: Pick<GameView, "people" | "isHost" | "me">) => {
  const person = view.people.find(({ id }) => id === player);
  if (person === undefined) return null;
  const isMine = person.id === view.me && !isPassedAround(view);
  return {
    face: person.face,
    title: isMine ? "دورك!" : `الدور على ${person.name}`,
    isPassedOn: canPlay && !isMine,
  };
};

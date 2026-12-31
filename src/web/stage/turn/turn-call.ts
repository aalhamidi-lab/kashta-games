import type { AskView, DishView, GameView, PersonView, RoundView } from "#game/index.ts";
import { namesOf } from "#web/stage/awards.ts";
import { isAlone, isOnOnePhone, isPassedAround } from "#web/table/one-phone.ts";

export interface TurnAsk {
  player: string | null;
  canPlay: boolean;
}

export const MY_TURN = "دورك!";

// what: the one person that this question is for, when one phone goes around.
export const playerOf = (ask: AskView) => ("player" in ask ? ask.player : null);

// what: how this screen calls whoever plays next, and whether the phone in hand has to go to them.
export const turnCall = ({ player, canPlay }: TurnAsk, view: Pick<GameView, "people" | "isHost" | "me">) => {
  const person = view.people.find(({ id }) => id === player);
  // why: whoever plays alone knows whose turn it is.
  if (person === undefined || isAlone(view)) return null;
  const isMine = person.id === view.me && !isPassedAround(view);
  return {
    face: person.face,
    title: isMine ? MY_TURN : `الدور على ${person.name}`,
    isPassedOn: canPlay && !isMine,
  };
};

export const cookCall = (
  { cook, canCook }: Pick<DishView, "cook" | "canCook">,
  view: Pick<GameView, "people" | "isHost" | "me">
) => {
  const call = turnCall({ player: cook, canPlay: canCook }, view);
  // why: here the host only presses for whoever has no phone, so a phone in a room never leaves the hand it is in.
  if (call === null || isOnOnePhone(view)) return call;
  if (cook === view.me) return { ...call, title: MY_TURN, isPassedOn: false };
  const [name = ""] = namesOf(view.people, [cook ?? ""]);
  return view.isHost && canCook ? { ...call, title: `اضغط حرف ${name}` } : call;
};

export const callFor = (ask: AskView, view: Pick<GameView, "people" | "isHost" | "me">) => {
  if (ask.kind === "dish") return ask.isRevealed ? null : cookCall(ask, view);
  return "player" in ask ? turnCall(ask, view) : null;
};

export const nextCall = ({ next }: Pick<DishView, "next">, people: PersonView[]) => {
  const [name] = namesOf(people, [next ?? ""]);
  return name === undefined ? "" : `الدور الجاي: ${name}`;
};

// why: this phone is in the hand of somebody who has just played on it, and its owner plays next.
export const isComingBack = ({ isBack }: Pick<RoundView, "isBack">, view: Pick<GameView, "people" | "isHost" | "me">) =>
  isBack && view.me !== null && isPassedAround(view);

const EVERYONE = "everyone";

export const nextIn = ({ queue, no, total }: Pick<RoundView, "queue" | "no" | "total">) =>
  queue[0] ?? (no < total ? EVERYONE : undefined);

export const afterTurn = (people: PersonView[], next: string | undefined) => {
  const call = nextCall({ next: next ?? null }, people);
  if (call !== "") return call;
  if (isAlone({ people })) return "";
  return next === EVERYONE ? "الدور الجاي للكل" : "خلصت الأدوار، باقي النتائج";
};

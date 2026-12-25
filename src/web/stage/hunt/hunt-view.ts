import type { AskView, GameView, HuntView } from "#game/index.ts";
import { isPassedAround } from "#web/table/one-phone.ts";

export const isHuntView = (ask: AskView): ask is HuntView => ask.kind === "balloons" || ask.kind === "whack";

// why: a phone that goes around speaks to everyone, so it calls each player by name.
export const readerOf = ({ player }: HuntView, view: Pick<GameView, "people" | "isHost" | "me">) =>
  player !== null && isPassedAround(view) ? null : view.me;

export const foundIn = ({ mine }: HuntView) => mine.filter(({ isRight }) => isRight).length;

export const hasFoundAll = (ask: HuntView) => foundIn(ask) === ask.rightCount;

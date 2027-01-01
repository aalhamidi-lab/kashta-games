import type { AskView, HuntView } from "#game/index.ts";

export const isHuntView = (ask: AskView): ask is HuntView => ask.kind === "balloons" || ask.kind === "whack";

export const foundIn = ({ mine }: HuntView) => mine.filter(({ isRight }) => isRight).length;

export const hasFoundAll = (ask: HuntView) => foundIn(ask) === ask.rightCount;

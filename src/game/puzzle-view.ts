import { wordLengths } from "#game/asks/land.ts";
import { recallScore } from "#game/asks/recall.ts";
import type { LandAsk, LineAsk, RecallAsk } from "#game/types.ts";
import type { AskViewBase } from "#game/view-base.ts";

export interface LineView extends AskViewBase {
  kind: "line";
  tiles: string[];
  poet: string;
  halves: [string, string] | null;
  isMineRight: boolean | null;
}

export interface LandView extends AskViewBase {
  kind: "land";
  tiles: string[];
  hint: string;
  lengths: number[];
  place: string | null;
  isMineRight: boolean | null;
}

export interface RecallView extends AskViewBase {
  kind: "recall";
  topic: string;
  step: RecallAsk["step"];
  looksAt: number;
  count: number;
  // why: what to remember is shown only while the table looks at it, and what to pick from only after it.
  looked: string[];
  options: string[];
  seen: number[] | null;
  mine: number[] | null;
  points: number | null;
}

export const landView = (ask: LandAsk, me: string | null, base: AskViewBase): LandView => ({
  ...base,
  kind: "land",
  tiles: ask.tiles,
  hint: ask.hint,
  lengths: wordLengths(ask.place),
  place: ask.isRevealed ? ask.place : null,
  isMineRight: me === null ? null : (ask.tried[me]?.isRight ?? null),
});

export const recallView = (ask: RecallAsk, me: string | null, base: AskViewBase): RecallView => {
  const { step, isRevealed, picks } = ask;
  const mine = me === null ? null : (picks[me]?.options ?? null);
  return {
    ...base,
    kind: "recall",
    topic: ask.topic,
    step,
    looksAt: ask.opensAt - ask.lookMs,
    count: ask.looked.length,
    looked: step === "looking" || isRevealed ? ask.looked : [],
    options: step === "picking" ? ask.options : [],
    seen: isRevealed ? ask.seen : null,
    mine,
    points: isRevealed && mine !== null ? recallScore(ask, mine) : null,
  };
};

export const lineView = (ask: LineAsk, me: string | null, base: AskViewBase): LineView => ({
  ...base,
  kind: "line",
  tiles: ask.tiles,
  poet: ask.poet,
  halves: ask.isRevealed ? ask.halves : null,
  isMineRight: me === null ? null : (ask.tried[me]?.isRight ?? null),
});

import { wordLengths } from "#game/asks/land.ts";
import { recallScore } from "#game/asks/recall.ts";
import { searchPoints } from "#game/asks/search.ts";
import type { LandAsk, LineAsk, RecallAsk, Round, SearchAsk } from "#game/types.ts";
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

export interface SearchView extends AskViewBase {
  kind: "search";
  player: string | null;
  canPlay: boolean;
  isHidden: boolean;
  topic: string;
  size: number;
  letters: string[];
  words: string[];
  // what: which of the words this phone found, and where each word lies once it may be known here.
  mine: number[];
  spots: (number[] | null)[];
  points: number;
  // why: only a screen that watches gets these, or every phone would hear of each other's every word.
  scores: Record<string, number> | null;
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

export const searchView = (
  { boards }: Pick<Round, "boards">,
  ask: SearchAsk,
  player: string | null,
  base: AskViewBase
): SearchView => {
  const { isRevealed, found, words, topic, size, letters } = ask;
  // why: when one phone goes around, everyone sees how that one player did as soon as it is over.
  const mine = found[player ?? (isRevealed ? ask.player : null) ?? ""] ?? [];
  const isHidden = boards > 0 && ask.player !== null && player === null && !isRevealed;
  return {
    ...base,
    kind: "search",
    player: ask.player,
    canPlay: player !== null,
    // why: those who already played would call out where the words are, and nobody could do that for them.
    isHidden,
    topic,
    size,
    letters: isHidden ? [] : letters,
    words: words.map(({ word }) => word),
    mine,
    spots: words.map(({ cells }, place) => (isRevealed || mine.includes(place) ? cells : null)),
    points: player === null ? 0 : searchPoints(ask, player),
    scores: player === null ? Object.fromEntries(Object.keys(found).map(id => [id, searchPoints(ask, id)])) : null,
  };
};

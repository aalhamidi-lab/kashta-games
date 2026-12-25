import type { Timed, WithOptions } from "#game/types.ts";

export interface LandAsk extends Timed {
  kind: "land";
  place: string;
  hint: string;
  tiles: string[];
  tried: Record<string, { at: number; isRight: boolean }>;
}

export interface ClueAsk extends WithOptions {
  kind: "clue";
  // why: the clues come out one by one, hardest first, and whoever answers sooner takes more.
  clues: string[];
  shown: number;
}

export interface RecallAsk extends Timed {
  kind: "recall";
  topic: string;
  // why: the table looks at what to remember until `opensAt`, and only then sees what to pick from.
  step: "looking" | "picking";
  lookMs: number;
  looked: string[];
  options: string[];
  seen: number[];
  picks: Record<string, { options: number[]; at: number }>;
}

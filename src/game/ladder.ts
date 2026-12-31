import type { Settings } from "#game/settings.ts";

export type Level = Settings["level"];

type Steps<T> = readonly [T, ...T[]];

// what: how a game gets harder from one question to the next, on its own and at each level a host may choose.
export interface Ladder<T> {
  mixed: Steps<T>;
  easy: Steps<T>;
  medium: Steps<T>;
  hard: Steps<T>;
}

const nameOf = (level: Level) => {
  if (level === null) return "mixed";
  return ({ 1: "easy", 2: "medium", 3: "hard" } as const)[level];
};

export const stepOf = <T>(ladder: Ladder<T>, level: Level, no: number): T => {
  const steps = ladder[nameOf(level)];
  return steps[Math.min(no, steps.length - 1)] ?? steps[0];
};

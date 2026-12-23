import type { Command, GameView, Refusal } from "#game/index.ts";

export const PROBLEMS = ["noRoom", "noCookies", "crowded", "oldPage"] as const;
export type Problem = (typeof PROBLEMS)[number];
export type Link = "connecting" | "live" | "weak" | Problem;

// what: a link that trying again by itself will not mend.
export const isProblem = (link: Link): link is Problem => PROBLEMS.some(problem => problem === link);

export interface TableState {
  link: Link;
  view: GameView | null;
}

// what: a game to play, whether a server runs it for many phones or this phone runs it alone.
export interface Table {
  isSolo: boolean;
  code: string;
  subscribe: (listener: () => void) => () => void;
  getState: () => TableState;
  act: (command: Command) => Promise<Refusal | null>;
  now: () => number;
  open: () => void;
  close: () => void;
}

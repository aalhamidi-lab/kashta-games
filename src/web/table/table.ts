import type { Command, GameView, Refusal } from "#game/index.ts";
import type { Watchers } from "#protocol/messages.ts";
import type { InkBoard } from "#web/table/ink-board.ts";

const PROBLEMS = [
  "noRoom",
  "noCookies",
  "crowded",
  "oldPage",
  "locked",
  "wrongKey",
  "sentOut",
  "tooMany",
  "lastRoom",
  "lastKey",
] as const;
export type Problem = (typeof PROBLEMS)[number];
type Link = "connecting" | "live" | "weak" | Problem;

// what: a link that trying again by itself will not mend.
export const isProblem = (link: Link): link is Problem => PROBLEMS.some(problem => problem === link);

const MISSES: ReadonlySet<Link> = new Set<Link>(["noRoom", "lastRoom", "wrongKey", "lastKey", "tooMany"]);

// why: the page tries again whenever it comes back to the front, and each of those would count as one more guess.
export const isMiss = (link: Link) => MISSES.has(link);

export const asksForKey = (link: Link) => link === "locked" || link === "wrongKey" || link === "lastKey";

export interface TableState {
  link: Link;
  view: GameView | null;
  // why: it is here, and not in the table, because it changes when the host chooses one.
  code: string;
  key: string | null;
  watchers: Watchers;
  // why: one phone or screen alone plays the nasheed for the whole room, and this says whether it is this one.
  isSpeaker: boolean;
}

// what: a game to play, whether a server runs it for many phones or this phone runs it alone.
export interface Table {
  isSolo: boolean;
  subscribe: (listener: () => void) => () => void;
  getState: () => TableState;
  act: (command: Command) => Promise<Refusal | null>;
  now: () => number;
  ink: InkBoard;
  open: () => void;
  close: () => void;
}

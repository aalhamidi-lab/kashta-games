// why: the website and the server read the same game JSON, so these names are the contract.
export type TalkDeck = "talk" | "story" | "wisdom" | "kind";
export type QuizKind = "quiz" | "verse" | "poll";
export type PuzzleKind = "word" | "line";
export type RoundSegment = "fast" | QuizKind | PuzzleKind;
export type Segment = "idle" | TalkDeck | RoundSegment;

export interface Topic {
  kind: "img" | "txt";
  ref: string;
  text: string;
}

export interface TalkPause {
  phase: "none";
  no: number;
  deck: TalkDeck;
}

export interface TalkTurn extends Topic {
  phase: "ready" | "talk" | "rate" | "done";
  tid: string;
  no: number;
  deck: TalkDeck;
  name: string;
  dur: number;
  rtime: number;
  end?: number;
  rateEnd?: number;
  n?: number;
  avg?: number;
}

interface AskedQuestion {
  k: number;
  c: string;
  q: string;
  opts: string[];
  secs: number;
  end: number;
}

export interface QuizQuestion extends AskedQuestion {
  poll?: false;
  qid: string;
  rev: boolean;
  a: string | null;
  win: string[];
  ref?: string;
}

export interface PollQuestion extends AskedQuestion {
  poll: true;
  qid: string;
  rev: boolean;
  counts: number[] | null;
}

export interface FastQuestion extends AskedQuestion {
  rid: string;
  go: number;
  done: boolean;
  a: string | null;
  winner: string | null;
  ref?: string;
}

interface PuzzleBase {
  rid: string;
  k: number;
  secs: number;
  go: number;
  end: number;
  done: boolean;
  winner: string | null;
  a?: string;
}

export interface WordPuzzle extends PuzzleBase {
  kind: "word";
  hint: string;
  shape: string[];
  ord: number[];
  show: Record<string, string>;
  cap: number;
  pts?: number;
}

export interface LinePuzzle extends PuzzleBase {
  kind: "line";
  toks: string[];
  poet: string;
  right?: string[];
}

interface Round<Q> {
  active: boolean;
  total: number;
  n: number;
  next?: number;
  q: Q | null;
}

export interface QuizRound extends Round<QuizQuestion | PollQuestion> {
  kind: QuizKind;
}

export type FastRound = Round<FastQuestion>;

export interface PuzzleRound extends Round<WordPuzzle | LinePuzzle> {
  kind: PuzzleKind;
}

export interface Game {
  mode: Segment;
  roster: string[];
  devs: number;
  manual: string[];
  slots?: number;
  title?: string;
  sub?: string;
  turn: number;
  talk: TalkPause | TalkTurn | null;
  quiz: QuizRound | null;
  fast: FastRound | null;
  puz: PuzzleRound | null;
  usedZ: string[];
  usedQ: string[];
  usedT: string[];
  usedI: string[];
  usedS: string[];
  usedW: string[];
  usedK: string[];
  usedP: string[];
  scores: Record<string, number>;
  hist: [name: string, points: number][];
  ts: number;
  rev?: number;
}

export interface Winner {
  name: string;
  at: number;
}

export interface Answer extends Winner {
  i: number;
}

export interface Rating {
  name: string;
  v: number;
}

export interface Seat {
  pid: string;
  name: string;
  manual: boolean;
}

export interface Signals {
  subject: string | null;
  answered: number;
  tried: number;
  rated: number;
  finished: boolean;
  winner: Winner | null;
  right: string[];
}

export type Secret = { rid: string; i: number } | { rid: string; a: string };

export interface Inputs {
  now: number;
  random: () => number;
  newId: () => string;
}

export type Blocked = "noPlayers" | "needsTwoPlayers" | "noContent";

export type PartyKind = "outsider" | "taboo" | "bomb" | "bluff" | "funny" | "tale" | "sketch" | "dial";

export interface Pair {
  from: string;
  to: string;
}

// why: these are played by talking, so the stage keeps who knows what and whose turn it is, and there is no question.
export interface Outsider {
  kind: "outsider";
  id: string;
  topic: string;
  word: string;
  options: string[];
  outsider: string;
  order: string[];
  step: "cards" | "asking" | "voting" | "guessing" | "done";
  seen: string[];
  // why: whoever has no phone reads their card on a host's, and it may show on that one phone alone.
  open: { person: string; device: string } | null;
  pairs: Pair[];
  pair: number;
  endsAt: number | null;
  votes: Record<string, string>;
  leans: Record<string, string>;
  guess: number | null;
  // why: they may come back while the result is still up, and it must go on saying why the round ended.
  hasLeft: boolean;
  gains: Record<string, number>;
}

export interface TabooCard {
  id: string;
  word: string;
  banned: string[];
}

export interface Said {
  card: string;
  word: string;
  result: "got" | "passed" | "banned" | "left";
  by: string | null;
}

export interface Taboo {
  kind: "taboo";
  id: string;
  step: "ready" | "talking" | "said" | "over";
  no: number;
  total: number;
  queue: string[];
  speaker: string;
  judge: string;
  card: TabooCard | null;
  cardAt: number;
  // what: the host's phone that is in the hand of whoever describes, when theirs is not here.
  holder: string | null;
  endsAt: number | null;
  said: Said[];
  gains: Record<string, number>;
}

export interface BombQuestion {
  id: string;
  text: string;
  options: string[];
  right: number;
}

export interface Bomb {
  kind: "bomb";
  id: string;
  step: "ready" | "burning" | "boom" | "over";
  no: number;
  total: number;
  order: string[];
  holder: string;
  // why: a question may come back after a lap, so each time one comes out it is a turn of its own.
  turn: number;
  question: BombQuestion | null;
  picked: number | null;
  thawsAt: number | null;
  // why: when it goes off is the whole game, so this never leaves the server.
  explodesAt: number | null;
  // why: however fast it goes around, it has to go off in the end.
  latestAt: number | null;
  passes: Record<string, number>;
  lost: string[];
  gains: Record<string, number>;
}

export interface BluffQuestion {
  id: string;
  text: string;
  answer: string;
  // why: whoever puts up the truth in other words would fool those who know it.
  alike: string[];
  decoys: string[];
  reference: string;
}

export interface BluffAnswer {
  id: string;
  text: string;
  kind: "true" | "lie" | "ours";
  authors: string[];
}

export interface Bluff {
  kind: "bluff";
  id: string;
  step: "writing" | "checking" | "choosing" | "shown" | "over";
  no: number;
  total: number;
  order: string[];
  question: BluffQuestion;
  // what: something did not suit the people in the room, and this question came for everyone in its place.
  isSwapped: boolean;
  lies: Record<string, string>;
  answers: BluffAnswer[];
  // why: a host who only runs the game reads them first, and may still change their mind until everyone sees them.
  dropped: string[];
  votes: Record<string, string>;
  leans: Record<string, string>;
  endsAt: number | null;
  gains: Record<string, number>;
}

export interface FunnyAnswer {
  id: string;
  text: string;
  authors: string[];
}

export interface Funny {
  kind: "funny";
  id: string;
  step: "writing" | "checking" | "choosing" | "shown" | "over";
  no: number;
  total: number;
  order: string[];
  opening: string;
  isSwapped: boolean;
  endings: Record<string, string>;
  answers: FunnyAnswer[];
  dropped: string[];
  votes: Record<string, string>;
  leans: Record<string, string>;
  endsAt: number | null;
  gains: Record<string, number>;
}

export interface Tale {
  kind: "tale";
  id: string;
  step: "ready" | "telling" | "voting" | "shown" | "over";
  no: number;
  total: number;
  queue: string[];
  teller: string;
  topic: string;
  // why: null until whoever tells it has chosen, so that nobody hears it before the choice is made.
  isTrue: boolean | null;
  votes: Record<string, boolean>;
  endsAt: number | null;
  gains: Record<string, number>;
}

export interface SketchTry {
  id: string;
  person: string;
  text: string;
}

export interface Sketch {
  kind: "sketch";
  id: string;
  step: "ready" | "drawing" | "shown" | "over";
  no: number;
  total: number;
  queue: string[];
  artist: string;
  card: { id: string; word: string; alike: string[] } | null;
  isSwapped: boolean;
  // why: another word brings another sheet for the lines, and its name says nothing of the word.
  paper: string;
  holder: string | null;
  found: Record<string, number>;
  tries: SketchTry[];
  endsAt: number | null;
  // why: around one phone the clock waits while the name of whoever knew it is looked for, with this much left on it.
  left: number | null;
  gains: Record<string, number>;
}

export interface Dial {
  kind: "dial";
  id: string;
  step: "ready" | "hinting" | "aiming" | "shown" | "over";
  no: number;
  total: number;
  queue: string[];
  giver: string;
  ends: { id: string; from: string; to: string } | null;
  target: number;
  isSwapped: boolean;
  holder: string | null;
  hint: string;
  order: string[];
  aims: Record<string, number>;
  leans: Record<string, number>;
  endsAt: number | null;
  gains: Record<string, number>;
}

export type PartyStage = Outsider | Taboo | Bomb | Bluff | Funny | Tale | Sketch | Dial;

export type PartyKind = "outsider" | "taboo";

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

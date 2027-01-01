// what: what somebody may have done more than once in an evening, each of which has a title of its own.
export type Deed =
  | "quran"
  | "prophets"
  | "religion"
  | "history"
  | "home"
  | "world"
  | "wild"
  | "folk"
  | "poetry"
  | "general"
  | "hidden"
  | "fooled"
  | "laugh"
  | "tale"
  | "sketch"
  | "dial"
  | "describe"
  | "guessed"
  | "calm"
  | "talk"
  | "sure"
  | "mates"
  | "first"
  | "spotted"
  | "search"
  | "memory"
  | "hunt"
  | "dish"
  | "word"
  | "right"
  | "joined";

export type Deeds = Partial<Record<Deed, number>>;

// why: a room lives for weeks, and a title is for what was done this evening.
export interface Diary {
  at: number;
  of: Record<string, Deeds>;
}

export interface Title {
  person: string;
  // what: null for whoever was here and did not play.
  deed: Deed | null;
  // why: whoever did the most of it takes the better of its two titles.
  isBest: boolean;
  // why: many may have only joined in, and the same title for all of them would be no title.
  nth: number;
  count: number;
}

export interface Titles {
  kind: "titles";
  id: string;
  // why: every screen counts from this moment, so the same title comes out on all of them together.
  opensAt: number;
  each: number;
  endsAt: number;
  isOut: boolean;
  given: Title[];
}

import type { Level } from "#game/ladder.ts";

// what: the games of fingers, where one phone serves whoever has none.
export type HandPart = "balloons" | "whack" | "globe" | "sure" | "search";
export type LapPart =
  | "talk"
  | "story"
  | "wisdom"
  | "poll"
  | "describe"
  | "tale"
  | "sketch"
  | "dial"
  | "mates"
  | HandPart;

// what: how hard it is, which is the same for everyone who plays in one lap.
export interface Terms {
  level: Level;
  // why: a table that chose no level still has to get questions that are as hard for one as for the other.
  grade: number | null;
  step: number;
}

// why: the points of a lap count only once every member who is here has had their chance.
export interface Lap {
  members: string[];
  had: string[];
  // why: whoever was cut off in the middle of their turn is called before the others.
  first: string | null;
  terms?: Terms | null | undefined;
}

export interface Excused {
  person: string;
  part: LapPart;
}

export type LapPart = "talk" | "story" | "wisdom" | "poll" | "describe" | "tale" | "mates";

// why: the points of a lap count only once every member who is here has had their chance.
export interface Lap {
  members: string[];
  had: string[];
  // why: whoever was cut off in the middle of their turn is called before the others.
  first: string | null;
}

export interface Excused {
  person: string;
  part: LapPart;
}

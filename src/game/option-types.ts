import type { Timed } from "#game/types.ts";

export interface Pick {
  option: number;
  at: number;
}

export interface WithOptions extends Timed {
  category: string;
  text: string;
  options: string[];
  // why: only the endings of a verse have one, and the others have none at all.
  origins: string[];
  right: number | null;
  reference: string;
  picks: Record<string, Pick>;
}

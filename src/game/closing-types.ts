import type { Segment } from "#game/types.ts";

export interface Mark {
  score: number;
  best: Segment | null;
}

export interface Evening {
  id: string;
  closedAt: number;
  // why: by phone and not by seat, because a host who only runs the game has a say as well.
  marks: Record<string, Mark>;
}

export interface Closing {
  kind: "closing";
  id: string;
  // why: every screen calls the places out from this moment, so one that opens later is in step with the others.
  calledAt: number;
  isRevealed: boolean;
  // why: whoever won opens one of these boxes, and the others open after it so the table sees what was missed.
  boxes: string[];
  box: number | null;
  // why: every screen shakes the box until the same moment, and one that loads meanwhile does not tell the prize early.
  openedAt: number | null;
}

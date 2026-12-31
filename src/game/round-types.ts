import type { Terms } from "#game/lap-types.ts";
import type { Ask, RoundKind } from "#game/types.ts";

export interface Round {
  kind: "round";
  id: string;
  segment: RoundKind;
  no: number;
  total: number;
  isOver: boolean;
  gains: Record<string, number>;
  // what: whose turn is still to come on a phone that goes around.
  queue: string[];
  // what: which of the boards that everyone plays at once this is, and how many there are.
  board: number;
  boards: number;
  terms: Terms | null;
  ask: Ask;
}

export type Progress = Omit<Round, "ask">;

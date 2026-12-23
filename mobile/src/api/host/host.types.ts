import type { Content } from "@/modules/content";
import type { Game, Seat } from "@/modules/game";

export interface HostPass {
  code: string;
  key: string;
}

export interface HostOverview {
  rawContent: Record<string, unknown>;
  content: Content;
  game: Game | null;
  seats: Seat[];
}

interface Stamped {
  end?: number;
}

interface StampedRound extends Stamped {
  rid: string;
  go?: number;
}

export interface Stamp {
  q?: (Stamped & { qid: string }) | null;
  f?: StampedRound | null;
  z?: StampedRound | null;
  t?: (Stamped & { tid: string; rateEnd?: number }) | null;
}

export type Saved = { type: "saved"; rev: number; stamp: Stamp } | { type: "outdated"; game: Game };

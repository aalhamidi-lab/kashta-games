import type { GameView, Segment, StageView } from "#game/index.ts";
import { hasEnded } from "#web/table/has-ended.ts";

// why: the winner's applause comes first, and the nasheed rises out of the end of it.
const APPLAUSE_MS = 2200;

// why: these are for the hand and the eye. In all others somebody reads, thinks or listens, and its words get in the way.
const PLAYED_BY_HAND = new Set<Segment>(["balloons", "whack", "globe"]);

export interface NasheedPlan {
  // what: how long it holds back once its time has come.
  wait: number;
  isLow: boolean;
}

// what: a deck to talk about has no results of its own, so it ends when the last one of the lap has had their turn.
const hasResults = (stage: StageView) => {
  if (stage.kind === "turn") return stage.round === null && stage.phase === "done" && stage.left === 0;
  return hasEnded(stage);
};

type Playing = Pick<GameView, "segment" | "stage"> & { settings: Pick<GameView["settings"], "hasNasheedInPlay"> };

// why: nobody plays yet in the lobby, in the break, or on the page that says how a segment is played.
export const nasheedPlan = ({ segment, stage, settings }: Playing): NasheedPlan | null => {
  if (stage === null) return { wait: 0, isLow: false };
  if (hasResults(stage)) return { wait: APPLAUSE_MS, isLow: false };
  return settings.hasNasheedInPlay && PLAYED_BY_HAND.has(segment) ? { wait: 0, isLow: true } : null;
};

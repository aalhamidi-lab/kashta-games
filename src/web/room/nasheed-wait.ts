import type { GameView, StageView } from "#game/index.ts";

// why: the winner's applause comes first, and the nasheed rises out of the end of it.
const APPLAUSE_MS = 2200;

// what: a deck to talk about has no results of its own, so it ends when the last one of the lap has had their turn.
const hasResults = (stage: StageView) => {
  if (stage.kind === "turn") return stage.round === null && stage.phase === "done" && stage.left === 0;
  return stage.kind === "closing" || stage.isOver;
};

// what: how long the nasheed holds back in the wait that is on now, or null while something is being played.
export const nasheedWait = ({ segment, stage }: Pick<GameView, "segment" | "stage">) => {
  if (stage !== null) return hasResults(stage) ? APPLAUSE_MS : null;
  return segment === "idle" ? 0 : null;
};

import type { Command, GameView } from "#game/index.ts";
import { isLapOn } from "#web/copy/laps.ts";

// what: the laps whose points would be left hanging if the host did this now.
export const lapsCutBy = (view: GameView, command: Command) => {
  const isCrowning = command.type === "segment" && command.segment === "closing";
  if (isCrowning) return view.stage?.kind === "closing" ? [] : view.laps;
  const isLeaving = command.type === "segment" || command.type === "stopRound";
  return isLeaving ? view.laps.filter(lap => isLapOn(view, lap)) : [];
};

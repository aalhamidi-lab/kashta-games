import type { GameView } from "#game/index.ts";
import { endTitle, lateText } from "#web/copy/laps.ts";
import { isInLap } from "#web/stage/talk/turn-parts.ts";

const hasGains = (gains: Record<string, number>) => Object.values(gains).some(points => points > 0);

// what: what to say when everyone has had their turn in the segment that is on, or null while some have not.
export const lapEndHere = (view: GameView) => {
  const { lapEnd, segment, stage } = view;
  if (lapEnd?.segment === segment) {
    // why: a word can be taken back after the lap ended, and then the results say that nobody earned anything.
    const hasPoints = lapEnd.hasPoints && (stage === null || !("gains" in stage) || hasGains(stage.gains));
    if (stage?.kind !== "turn" && !hasPoints && lapEnd.late.length === 0) return null;
    return {
      title: endTitle({ hasPoints }),
      late: lateText(view, lapEnd.late, stage?.kind === "turn" && stage.round === null),
    };
  }
  // why: nobody earns anything in these, so the game keeps no lap of them, and the last turn is the end.
  const isLastTalk = stage?.kind === "turn" && stage.phase === "done" && stage.left === 0 && !isInLap(stage);
  return isLastTalk ? { title: endTitle({ hasPoints: false }), late: null } : null;
};

import type { GameView } from "#game/index.ts";
import { endTitle, lateText } from "#web/copy/laps.ts";
import { isInLap } from "#web/stage/talk/turn-parts.ts";

// what: what to say when everyone has had their turn in the segment that is on, or null while some have not.
export const lapEndHere = (view: GameView) => {
  const { lapEnd, segment, stage } = view;
  if (lapEnd?.segment === segment) {
    return {
      title: endTitle(lapEnd),
      late: lateText(view, lapEnd.late, stage?.kind === "turn" && stage.round === null),
    };
  }
  // why: nobody earns anything in these, so the game keeps no lap of them, and the last turn is the end.
  const isLastTalk = stage?.kind === "turn" && stage.phase === "done" && stage.left === 0 && !isInLap(stage);
  return isLastTalk ? { title: endTitle({ hasPoints: false }), late: null } : null;
};

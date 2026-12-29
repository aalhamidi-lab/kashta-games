import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";
import { cueBetween } from "#web/sound/moments.ts";
import { useTable } from "#web/table/use-table.ts";

// what: a sound for what the others do: somebody comes in, answers, or hands over the turn.
export const useMoments = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    const seen = { view: getState().view };
    return subscribe(() => {
      const { view, isSpeaker } = getState();
      const before = seen.view;
      seen.view = view;
      if (before === null || view === null || before === view) return;
      const cue = cueBetween(before, view, isSpeaker);
      if (cue !== null) playCue(cue);
    });
  }, [subscribe, getState]);
};

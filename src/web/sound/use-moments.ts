import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";
import type { Cue } from "#web/sound/effects.ts";
import { cueBetween } from "#web/sound/moments.ts";
import { useTable } from "#web/table/use-table.ts";

// why: the turn often comes together with the end of the one before, which would drown it.
const KNOCK_AFTER_MS = 350;
const GRAIN_EVERY_MS = 250;

const heardAt = { grain: 0 };

const sound = (cue: Cue) => {
  if (cue === "knock") {
    window.setTimeout(playCue, KNOCK_AFTER_MS, cue);
    return;
  }
  // why: fifteen people answer within a few seconds, and that must not rattle.
  if (cue === "drop" && performance.now() - heardAt.grain < GRAIN_EVERY_MS) return;
  if (cue === "drop") heardAt.grain = performance.now();
  playCue(cue);
};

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
      if (cue !== null) sound(cue);
    });
  }, [subscribe, getState]);
};

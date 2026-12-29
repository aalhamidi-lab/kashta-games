import { useEffect } from "react";

import { muted } from "#web/sound/cues.ts";
import { lineBetween, sceneOf } from "#web/sound/narration.ts";
import { hasVoices, hush, say } from "#web/sound/voices.ts";
import { useTable } from "#web/table/use-table.ts";

// what: a voice for the whole room, out of the one phone or screen that speaks for it.
export const useNarrator = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    if (!hasVoices) return undefined;
    const seen: { view: ReturnType<typeof getState>["view"]; takeBack: (() => void) | undefined } = {
      view: getState().view,
      takeBack: undefined,
    };
    const stops = [
      muted.subscribe(() => {
        if (muted.get()) hush();
      }),
      subscribe(() => {
        const { view, isSpeaker } = getState();
        const before = seen.view;
        seen.view = view;
        if (before === null || view === null || before === view) return;
        if (sceneOf(before) !== sceneOf(view)) seen.takeBack?.();
        const line = isSpeaker && view.settings.hasNarrator ? lineBetween(before, view) : null;
        if (line !== null) seen.takeBack = say(line.moment, line.wait);
      }),
    ];
    return () => {
      seen.takeBack?.();
      hush();
      for (const stop of stops) stop();
    };
  }, [subscribe, getState]);
};

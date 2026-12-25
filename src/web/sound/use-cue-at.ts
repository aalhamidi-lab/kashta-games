import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";
import type { Cue } from "#web/sound/effects.ts";
import { useTable } from "#web/table/use-table.ts";

export const useCueAt = (at: number | null, cue: Cue) => {
  const { now } = useTable();
  useEffect(() => {
    if (at === null || at < now()) return undefined;
    const timer = window.setTimeout(playCue, at - now(), cue);
    return () => window.clearTimeout(timer);
  }, [at, cue, now]);
};

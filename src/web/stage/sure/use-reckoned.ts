import { useEffect, useState } from "react";

import { playCue } from "#web/sound/cues.ts";
import { PACE_MS, reckonedAt } from "#web/stage/sure/reckoning.ts";
import { useTable } from "#web/table/use-table.ts";

// what: how many of the results are out by now. They come one by one, and one device alone sounds them.
export const useReckoned = (count: number, isQuiet: boolean) => {
  const { getState } = useTable();
  const [out, setOut] = useState(0);
  useEffect(() => {
    if (out >= count) return undefined;
    const timer = window.setTimeout(
      () => {
        setOut(out + 1);
        if (!isQuiet && getState().isSpeaker) playCue("pop");
      },
      out === 0 ? reckonedAt(0) : PACE_MS
    );
    return () => window.clearTimeout(timer);
  }, [out, count, isQuiet, getState]);
  return out;
};

import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";

const SLOWEST_MS = 950;
const FASTEST_MS = 380;
// why: it grows faster by the time that has passed, and so it tells nothing about when the bomb goes off.
const FULL_SPEED_MS = 45_000;

export const useFuse = (isBurning: boolean) => {
  useEffect(() => {
    if (!isBurning) return;
    const startedAt = performance.now();
    const timer = { id: 0 };
    const beat = () => {
      playCue("fuse");
      const share = Math.min(1, (performance.now() - startedAt) / FULL_SPEED_MS);
      timer.id = window.setTimeout(beat, SLOWEST_MS + (FASTEST_MS - SLOWEST_MS) * share);
    };
    timer.id = window.setTimeout(beat, SLOWEST_MS);
    return () => window.clearTimeout(timer.id);
  }, [isBurning]);
};

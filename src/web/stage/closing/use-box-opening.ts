import { useEffect } from "react";

import type { ClosingView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useTable } from "#web/table/use-table.ts";

// why: the last beat of the drum throws the lid off, and until then the box shakes and nobody knows what is in it.
export const OPENS_MS = 2000;
// why: the sound has to be on its way before the lid moves, or the lid would stop it.
const AHEAD_MS = 40;

export const useBoxOpening = ({ box, openedAt }: Pick<ClosingView, "box" | "openedAt">) => {
  const { now } = useTable();
  const opensAt = (openedAt ?? 0) + OPENS_MS;
  const isTold = useHasPassed(opensAt);
  const isOpening = box !== null && !isTold;
  useEffect(() => {
    if (!isOpening) return undefined;
    playCue("drum");
    const opening = window.setTimeout(() => playCue("win"), opensAt - now() - AHEAD_MS);
    return () => window.clearTimeout(opening);
  }, [isOpening, opensAt, now]);
  return { isOpening, isOpen: box !== null && isTold };
};

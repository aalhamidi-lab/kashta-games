import { useEffect } from "react";

import type { StageView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import type { Cue } from "#web/sound/effects.ts";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { useTable, useView } from "#web/table/use-table.ts";

const LAST_SECONDS = 5;

interface Moments {
  id: string;
  opensAt: number | null;
  endsAt: number | null;
}

const NOTHING: Moments = { id: "", opensAt: null, endsAt: null };

const momentsOf = (stage: StageView | null): Moments => {
  if (stage?.kind === "turn") return { id: `${stage.id}${stage.phase}`, opensAt: null, endsAt: stage.endsAt };
  if (stage?.kind !== "round" || stage.isOver || stage.ask.isRevealed || stage.ask.isClosing) return NOTHING;
  return { id: stage.ask.id, opensAt: stage.ask.opensAt, endsAt: stage.ask.endsAt };
};

const useCueAt = (at: number | null, cue: Cue) => {
  const { now } = useTable();
  useEffect(() => {
    if (at === null || at < now()) return undefined;
    const timer = window.setTimeout(playCue, at - now(), cue);
    return () => window.clearTimeout(timer);
  }, [at, cue, now]);
};

// what: the sounds everyone hears together: the count in, the start, the last seconds and the end of a talk.
export const useGameSounds = () => {
  const { stage } = useView();
  const { id, opensAt, endsAt } = momentsOf(stage);
  const untilOpen = useSecondsLeft(opensAt);
  const untilEnd = useSecondsLeft(endsAt);
  const isTicking = untilOpen > 0 || (untilEnd > 0 && untilEnd <= LAST_SECONDS);
  const tick = isTicking ? `${id} ${untilOpen} ${untilEnd}` : null;
  useCueAt(opensAt, "go");
  useCueAt(stage?.kind === "turn" && stage.phase === "talking" ? endsAt : null, "whistle");
  useEffect(() => {
    if (tick !== null) playCue("clock");
  }, [tick]);
};

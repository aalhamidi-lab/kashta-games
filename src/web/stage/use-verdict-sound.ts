import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";
import type { Cue } from "#web/sound/effects.ts";

const CUE = { cheer: "right", oops: "wrong", hello: "shaker", found: "pop", win: "win" } as const;

export type Mood = keyof typeof CUE;

// why: beside a verse or a prophet there is no applause, no buzzer and no shaker.
const CALM: Partial<Record<Mood, Cue>> = { cheer: "done", oops: "nudge" };

const table = { isLive: false };

// why: what already stands there when somebody comes in is old news, and one phone would applaud by itself.
export const useLiveStage = (isShown: boolean) => {
  useEffect(() => {
    table.isLive = isShown;
    return () => {
      table.isLive = false;
    };
  }, [isShown]);
};

const soundVerdict = (mood: Mood, isCalm: boolean) => {
  const cue = isCalm ? CALM[mood] : CUE[mood];
  if (table.isLive && cue !== undefined) playCue(cue);
};

export const useVerdictSound = (mood: Mood, isCalm = false) => {
  useEffect(() => {
    soundVerdict(mood, isCalm);
  }, [mood, isCalm]);
};

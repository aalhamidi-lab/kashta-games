import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";

const CUE = { cheer: "right", oops: "wrong", hello: "shaker", found: "pop", win: "win" } as const;

export type Mood = keyof typeof CUE;

export const useVerdictSound = (mood: Mood) => {
  useEffect(() => {
    playCue(CUE[mood]);
  }, [mood]);
};

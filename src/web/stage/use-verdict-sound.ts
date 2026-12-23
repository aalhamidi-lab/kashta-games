import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";

const CUE = { cheer: "right", oops: "wrong", hello: "bell", win: "win" } as const;

export const useVerdictSound = (mood: keyof typeof CUE) => {
  useEffect(() => {
    playCue(CUE[mood]);
  }, [mood]);
};

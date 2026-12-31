import { useEffect, useState } from "react";

import type { ClosingView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";

// why: the last beat of the drum throws the lid off, and until then the box shakes and nobody knows what is in it.
const OPENS_MS = 2000;

export const useBoxOpening = ({ box }: Pick<ClosingView, "box">) => {
  // why: whoever comes to boxes that are open already does not wait for them again.
  const [isTold, setIsTold] = useState(box !== null);
  const isOpening = box !== null && !isTold;
  useEffect(() => {
    if (!isOpening) return undefined;
    playCue("drum");
    const opening = window.setTimeout(() => {
      setIsTold(true);
      playCue("win");
    }, OPENS_MS);
    return () => window.clearTimeout(opening);
  }, [isOpening]);
  return { isOpening, isOpen: box !== null && isTold };
};

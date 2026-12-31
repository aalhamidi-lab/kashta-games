import { useEffect, useRef, useState } from "react";

import { wantsCalm } from "#web/ui/calm.ts";

const COUNT_MS = 800;
const FASTEST_AT_FIRST = 3;

// what: a number that runs to its new amount in the place of jumping there. It may start below the first one it is given.
export const useCounted = (amount: number, start = amount) => {
  const [shown, setShown] = useState(() => (wantsCalm() ? amount : start));
  const reached = useRef(shown);
  useEffect(() => {
    const from = reached.current;
    const began = performance.now();
    let frame = 0;
    const count = (now: number) => {
      const part = wantsCalm() ? 1 : Math.min(1, Math.max(0, (now - began) / COUNT_MS));
      reached.current = Math.round(from + (amount - from) * (1 - (1 - part) ** FASTEST_AT_FIRST));
      setShown(reached.current);
      if (part < 1) frame = window.requestAnimationFrame(count);
    };
    if (from !== amount) frame = window.requestAnimationFrame(count);
    return () => window.cancelAnimationFrame(frame);
  }, [amount]);
  return shown;
};

import { useEffect, useState } from "react";

const PATIENCE_MS = 2000;

// why: the answer to a tap takes a moment, and the next tap has to go on from the number that this one asked for.
export const useWanted = (actual: number) => {
  const [wanted, setWanted] = useState<number | null>(null);
  useEffect(() => {
    if (wanted === null) return undefined;
    const timer = window.setTimeout(setWanted, wanted === actual ? 0 : PATIENCE_MS, null);
    return () => window.clearTimeout(timer);
  }, [wanted, actual]);
  return { shown: wanted ?? actual, want: setWanted };
};

import { useEffect, useState } from "react";

const SETTLE_MS = 400;
// why: these end what is on for everyone, and stand where the host has been pressing for the next turn.
const LEAVE_MS = 1000;
const LEAVING: ReadonlySet<string> = new Set(["segment", "pick"]);

export const useSettled = (meaning: string) => {
  const [settled, setSettled] = useState(meaning);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(meaning), LEAVING.has(meaning) ? LEAVE_MS : SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [meaning]);
  return settled === meaning;
};

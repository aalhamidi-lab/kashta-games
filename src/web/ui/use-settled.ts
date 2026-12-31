import { useEffect, useState } from "react";

const SETTLE_MS = 400;
// why: this one takes everyone somewhere else, and stands where the host has been pressing for the next turn.
const LEAVE_MS = 1000;

export const useSettled = (meaning: string) => {
  const [settled, setSettled] = useState(meaning);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(meaning), meaning === "segment" ? LEAVE_MS : SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [meaning]);
  return settled === meaning;
};

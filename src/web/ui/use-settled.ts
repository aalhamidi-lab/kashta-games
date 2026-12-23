import { useEffect, useState } from "react";

const SETTLE_MS = 400;

export const useSettled = (meaning: string) => {
  const [settled, setSettled] = useState(meaning);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(meaning), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [meaning]);
  return settled === meaning;
};

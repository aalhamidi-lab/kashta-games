import { useEffect, useState } from "react";

const PATIENCE_MS = 3500;

export const useConfirm = (onConfirm: () => void) => {
  const [isAsking, setIsAsking] = useState(false);
  useEffect(() => {
    if (!isAsking) return undefined;
    const timer = window.setTimeout(() => setIsAsking(false), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [isAsking]);

  const press = () => {
    setIsAsking(!isAsking);
    if (isAsking) onConfirm();
  };
  return { isAsking, press };
};

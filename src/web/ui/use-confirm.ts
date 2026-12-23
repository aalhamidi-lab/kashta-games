import { useEffect, useState } from "react";

import { useSinglePress } from "#web/ui/use-single-press.ts";

const PATIENCE_MS = 3500;

export const useConfirm = (onConfirm: () => void) => {
  const [isAsking, setIsAsking] = useState(false);
  const pressOnce = useSinglePress();
  useEffect(() => {
    if (!isAsking) return undefined;
    const timer = window.setTimeout(() => setIsAsking(false), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [isAsking]);

  const press = () =>
    pressOnce(() => {
      setIsAsking(!isAsking);
      if (isAsking) onConfirm();
    });
  return { isAsking, press };
};

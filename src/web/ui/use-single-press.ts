import { useRef } from "react";

const DOUBLE_TAP_MS = 400;

// why: a finger often lands twice, and the second tap would press whatever the button has just turned into.
export const useSinglePress = () => {
  const pressedAt = useRef(0);
  return (run: () => void) => {
    const now = Date.now();
    const isSecondTap = now - pressedAt.current < DOUBLE_TAP_MS;
    pressedAt.current = now;
    if (!isSecondTap) run();
  };
};

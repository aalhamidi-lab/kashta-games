import { useRef } from "react";

const DOUBLE_TAP_MS = 400;

// why: a finger often lands twice, and the second tap would press whatever the button has just turned into.
export const useSinglePress = () => {
  const pressedAt = useRef(-DOUBLE_TAP_MS);
  return (run: () => void) => {
    const now = performance.now();
    if (now - pressedAt.current < DOUBLE_TAP_MS) return;
    // why: only a press that counts starts the wait, or whoever keeps tapping would never get through.
    pressedAt.current = now;
    run();
  };
};

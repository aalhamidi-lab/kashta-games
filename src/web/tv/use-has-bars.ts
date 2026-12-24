import { useSyncExternalStore } from "react";

const ROUGHLY = 10;

const subscribe = (listener: () => void) => {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
};

// what: whether the browser's bars take a part of an iPhone's screen. Any other screen has a button for that.
const hasBars = () => {
  const { width, height } = window.screen;
  return !document.fullscreenEnabled && window.innerHeight < Math.min(width, height) - ROUGHLY;
};

export const useHasBars = () => useSyncExternalStore(subscribe, hasBars);

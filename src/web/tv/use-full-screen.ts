import { useSyncExternalStore } from "react";

const subscribe = (listener: () => void) => {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
};

const isFull = () => document.fullscreenElement !== null;

// why: an Android phone then turns by itself, and any other screen refuses and stays as it is.
const fill = async () => {
  try {
    await document.documentElement.requestFullscreen();
    await window.screen.orientation.lock("landscape");
  } catch {
    // what: the page is useful at any size.
  }
};

// why: an iPhone cannot fill its screen with a page, so it is not offered there.
export const useFullScreen = () => {
  const isFilled = useSyncExternalStore(subscribe, isFull);
  return { canFill: document.fullscreenEnabled && !isFilled, fill: () => void fill() };
};

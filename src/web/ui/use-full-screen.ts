import { useSyncExternalStore } from "react";

const subscribe = (listener: () => void) => {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
};

const isFull = () => document.fullscreenElement !== null;

const fill = async (isSideways: boolean) => {
  try {
    await document.documentElement.requestFullscreen();
    // why: an Android phone then turns by itself, and any other screen refuses and stays as it is.
    if (isSideways) await window.screen.orientation.lock("landscape");
  } catch {
    // what: the page is useful at any size.
  }
};

// why: an iPhone cannot fill its screen with a page, so it is not offered there.
export const useFullScreen = ({ isSideways }: { isSideways: boolean }) => {
  const isFilled = useSyncExternalStore(subscribe, isFull);
  return {
    canFill: document.fullscreenEnabled,
    isFilled,
    toggle: () => void (isFilled ? document.exitFullscreen() : fill(isSideways)),
  };
};

import { useSyncExternalStore, type RefObject } from "react";

const MOST_HIDDEN = 0.4;

// why: the page also grows above such a part, when a name or another question comes in.
const subscribe = (look: () => void) => {
  const watcher = new ResizeObserver(look);
  watcher.observe(document.body);
  window.addEventListener("scroll", look, { passive: true });
  window.addEventListener("resize", look);
  return () => {
    watcher.disconnect();
    window.removeEventListener("scroll", look);
    window.removeEventListener("resize", look);
  };
};

// what: whether a part of the page lies under the edge, or under the bar that its own scroll margin leaves room for.
export const useIsUnder = (ref: RefObject<HTMLElement | null>) =>
  useSyncExternalStore(subscribe, () => {
    const part = ref.current;
    if (part === null) return false;
    const { top, height } = part.getBoundingClientRect();
    const edge = window.innerHeight - Number.parseFloat(getComputedStyle(part).scrollMarginBottom);
    return top + height * (1 - MOST_HIDDEN) > edge;
  });

import { useSyncExternalStore } from "react";

import { Store } from "#web/table/store.ts";

const EVENTS = ["pointermove", "pointerdown", "keydown"] as const;
const REST_MS = 7000;

const awake = new Store(true);
const rest: { timer: number | undefined } = { timer: undefined };

const wake = () => {
  window.clearTimeout(rest.timer);
  rest.timer = window.setTimeout(() => awake.set(false), REST_MS);
  if (!awake.get()) awake.set(true);
};

const subscribe = (listener: () => void) => {
  const forget = awake.subscribe(listener);
  for (const event of EVENTS) window.addEventListener(event, wake);
  wake();
  return () => {
    forget();
    window.clearTimeout(rest.timer);
    for (const event of EVENTS) window.removeEventListener(event, wake);
  };
};

// what: whether someone touched this screen, or its mouse or remote, a moment ago.
export const useIsAwake = () => useSyncExternalStore(subscribe, awake.get);

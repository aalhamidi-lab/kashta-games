import { useSyncExternalStore } from "react";

import { useTable } from "#web/table/use-table.ts";

const TICK_MS = 100;
const SECOND_MS = 1000;

const listeners = new Set<() => void>();
const beat: { id: number | undefined } = { id: undefined };

const tick = () => {
  for (const listener of listeners) listener();
};

// why: every clock on the page shares one timer, and it stops when none is showing.
const subscribe = (listener: () => void) => {
  if (listeners.size === 0) beat.id = window.setInterval(tick, TICK_MS);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.clearInterval(beat.id);
  };
};

export const useSecondsLeft = (at: number | null) => {
  const { now } = useTable();
  return useSyncExternalStore(subscribe, () => (at === null ? 0 : Math.max(0, Math.ceil((at - now()) / SECOND_MS))));
};

export const useHasPassed = (at: number) => {
  const { now } = useTable();
  return useSyncExternalStore(subscribe, () => now() >= at);
};

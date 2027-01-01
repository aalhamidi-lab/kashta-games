import { useSyncExternalStore } from "react";

import { longestLead, type RoundView } from "#game/index.ts";
import { startOf } from "#web/stage/start-of.ts";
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

// why: a count to a question never begins above its own length, whatever the clock of the device says.
export const useLeadLeft = ({ ask, segment }: RoundView) =>
  Math.min(useSecondsLeft(startOf(ask)), longestLead(segment) / SECOND_MS);

const STEPS = 240;

export const useShareLeft = (startsAt: number, endsAt: number) => {
  const { now } = useTable();
  return useSyncExternalStore(subscribe, () => {
    const share = (endsAt - now()) / (endsAt - startsAt);
    return Math.round(Math.min(1, Math.max(0, share)) * STEPS) / STEPS;
  });
};

// what: how many of these moments have passed.
export const useCountPassed = (moments: number[]) => {
  const { now } = useTable();
  return useSyncExternalStore(subscribe, () => moments.filter(at => now() >= at).length);
};

export const useHasPassed = (at: number) => {
  const { now } = useTable();
  return useSyncExternalStore(subscribe, () => now() >= at);
};

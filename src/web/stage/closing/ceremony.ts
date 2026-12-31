import { useEffect, useSyncExternalStore } from "react";

import type { GameView } from "#game/index.ts";
import { podiumOf } from "#web/poster/podium.ts";
import { playCue } from "#web/sound/cues.ts";
import { Store } from "#web/table/store.ts";
import { useTable } from "#web/table/use-table.ts";

const PLACE_MS = 2000;
// why: the last beat of the drum brings the winner out.
const DRUM_MS = 1000;

// what: the place that is being called out, from the third to the first, or null when nothing is held back.
const calling = new Store<number | null>(null);

const isClosing = ({ stage }: GameView) => stage?.kind === "closing";

// what: the places to call out, the lowest first. A table without points has no winner to wait for.
export const placesToCall = ({ people }: Pick<GameView, "people">) =>
  podiumOf(people)
    .map(({ place }) => place)
    .reverse();

const call = ([place, ...rest]: number[], later: (step: () => void, ms: number) => void) => {
  calling.set(place ?? null);
  if (place === undefined) {
    playCue("win");
    return;
  }
  playCue(place === 1 ? "drum" : "sign");
  later(() => call(rest, later), place === 1 ? DRUM_MS : PLACE_MS);
};

// why: whoever comes in later finds the winner crowned already, and is not kept waiting for old news.
export const useCeremony = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    const seen = { view: getState().view };
    const timer: { id: number | undefined } = { id: undefined };
    const stop = subscribe(() => {
      const { view } = getState();
      const before = seen.view;
      if (view === null || view === before) return;
      seen.view = view;
      if (!isClosing(view)) {
        window.clearTimeout(timer.id);
        calling.set(null);
        return;
      }
      if (before === null || isClosing(before)) return;
      const places = placesToCall(view);
      if (places.length === 0) {
        playCue("shaker");
        return;
      }
      call(places, (step, ms) => {
        timer.id = window.setTimeout(step, ms);
      });
    });
    return () => {
      stop();
      window.clearTimeout(timer.id);
      calling.set(null);
    };
  }, [subscribe, getState]);
};

export const useCalling = () => useSyncExternalStore(calling.subscribe, calling.get);

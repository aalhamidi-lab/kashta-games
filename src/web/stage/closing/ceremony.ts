import { useEffect, useRef } from "react";

import type { ClosingView, GameView } from "#game/index.ts";
import { podiumOf } from "#web/poster/podium.ts";
import { playCue } from "#web/sound/cues.ts";
import { useCountPassed } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";

// why: the last beat of the drum brings the winner out, and that is the moment everyone waits for.
export const CALL_MS = 2000;

const closingOn = ({ stage }: Pick<GameView, "stage">): ClosingView | null =>
  stage?.kind === "closing" ? stage : null;

// what: the places to call out, the lowest first. A table without points has no winner to wait for.
export const placesToCall = ({ people }: Pick<GameView, "people">) =>
  podiumOf(people)
    .map(({ place }) => place)
    .reverse();

// what: the place that is being called out, from the third to the first, or null when nothing is held back.
export const useCalling = () => {
  const view = useView();
  const calledAt = closingOn(view)?.calledAt ?? null;
  const places = calledAt === null ? [] : placesToCall(view);
  const passed = useCountPassed(places.map((_, turn) => (calledAt ?? 0) + (turn + 1) * CALL_MS));
  return places[passed] ?? null;
};

const cueFor = (place: number | null, wasCalling: boolean) => {
  if (place !== null) return place === 1 ? "drum" : "sign";
  return wasCalling ? "win" : "shaker";
};

export const useCeremony = () => {
  const view = useView();
  const place = useCalling();
  const closing = closingOn(view)?.calledAt ?? null;
  const last = useRef({ closing, place: null as number | null, isNew: true });
  useEffect(() => {
    const before = last.current;
    last.current = { closing, place, isNew: false };
    // why: whoever opens the page when the winner is out already has nothing new to hear.
    if (closing === null || (before.isNew && place === null)) return;
    if (!before.isNew && before.closing === closing && before.place === place) return;
    playCue(cueFor(place, before.closing === closing && before.place !== null));
  }, [closing, place]);
};

import { batch, type Observable } from "@legendapp/state";
import { QueryObserver } from "@tanstack/react-query";

import { ApiError } from "@/api/lib/client";
import { roomQueries, type Device, type RoomSnapshot } from "@/api/room";
import { queryClient } from "@/lib/query-client";
import type { Game } from "@/modules/game";
import type { Clock } from "@/modules/room/clock";
import type { RoomState } from "@/modules/room/room.types";

const SILENT_FAILURES = 2;

interface ConnectionOptions {
  device: Device;
  state$: Observable<RoomState>;
  clock: Clock;
  paceOf: (game: Game | null) => number;
  mayAdopt?: (game: Game) => boolean;
  onSeatCount?: (count: number) => void;
}

const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404;

export const connect = ({ device, state$, clock, paceOf, mayAdopt = () => true, onSeatCount }: ConnectionOptions) => {
  let failures = 0;
  let hasArrived = false;

  const receive = (snapshot: RoomSnapshot) => {
    const { game, signals, seatsTaken, me } = snapshot;
    failures = 0;
    hasArrived = true;
    clock.sync(snapshot.clock);
    batch(() => {
      if (game !== null && mayAdopt(game)) state$.game.set(game);
      state$.signals.set(signals);
      state$.seatsTaken.set(seatsTaken);
      state$.me.set(me);
      state$.now.set(clock.now());
      state$.link.set("live");
    });
    onSeatCount?.(seatsTaken);
  };

  const fail = (error: Error) => {
    failures += 1;
    if (isMissing(error)) state$.link.set("missing");
    else if (failures > SILENT_FAILURES) state$.link.set(hasArrived ? "weak" : "unreachable");
  };

  const observer = new QueryObserver(queryClient, {
    ...roomQueries.state(device),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: "always",
    refetchInterval: ({ state }) => (isMissing(state.error) ? false : paceOf(state.data?.game ?? null)),
    notifyOnChangeProps: ["dataUpdatedAt", "errorUpdatedAt"],
  });

  return observer.subscribe(({ data, error }) => {
    if (error !== null) fail(error);
    else if (data !== undefined) receive(data);
  });
};

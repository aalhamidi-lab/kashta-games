import { observable, type Observable } from "@legendapp/state";

import { DEFAULT_SETTINGS } from "@/modules/content";
import type { Game, Inputs } from "@/modules/game";
import type { Clock } from "@/modules/room/clock";
import { createDirector } from "@/modules/room/host/director";
import { createGameActions } from "@/modules/room/host/game-actions";
import { createKeeper } from "@/modules/room/host/keeper";
import { createSaver } from "@/modules/room/host/saver";
import type { Notify } from "@/modules/room/room-state";
import type { Host, HostState, HostTransport, RoomState } from "@/modules/room/room.types";
import { libraryBank } from "@/stores/library-store";
import { newId } from "@/utils/new-id";

interface HostOptions {
  state$: Observable<RoomState>;
  clock: Pick<Clock, "now">;
  transport: HostTransport;
  notify: Notify;
}

export const createHost = ({ state$, clock, transport, notify }: HostOptions) => {
  const host$ = observable<HostState>({
    isLoaded: false,
    content: { bank: libraryBank(), settings: DEFAULT_SETTINGS },
    seats: [],
  });
  const inputs = (): Inputs => ({ now: clock.now(), random: Math.random, newId });
  const saver = createSaver({ state$, clock, saveGame: transport.saveGame, notify });
  const director = createDirector({ state$, host$, clock, transport, saver, inputs });
  const keeper = createKeeper({ state$, host$, transport, saver, notify });
  const host: Host = {
    state$: host$,
    actions: { ...createGameActions({ state$, host$, saver, director, inputs, notify }), ...keeper.actions },
  };

  return {
    host,
    load: keeper.load,
    onSeatCount: keeper.onSeatCount,
    mayAdopt: ({ rev = 0 }: Game) => saver.isSettled() && !director.isBusy() && rev >= (state$.game.peek().rev ?? 0),
    tick: async () => {
      saver.retry();
      await director.tick();
    },
  };
};

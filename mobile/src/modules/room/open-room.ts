import type { Observable } from "@legendapp/state";

import { turnOnStage } from "@/modules/game";
import { createClock, type Clock } from "@/modules/room/clock";
import { connect } from "@/modules/room/connection";
import { createHost } from "@/modules/room/host/create-host";
import { createServerTransport } from "@/modules/room/host/server-transport";
import { createSoloTransport } from "@/modules/room/host/solo-transport";
import { paceOf } from "@/modules/room/pace";
import { createPlayerActions } from "@/modules/room/player-actions";
import { createNotifier, createRoomState } from "@/modules/room/room-state";
import type { PlayerActions, Room, RoomState } from "@/modules/room/room.types";
import { device$ } from "@/stores/device-store";
import { myMoves$ } from "@/stores/my-moves-store";

const TICK_MS = 250;
const HOST_PACE_MS = 1200;

export const SOLO_CODE = "solo";

const startTicking = (state$: Observable<RoomState>, clock: Clock, tick: (() => Promise<void>) | undefined) => {
  const ticker = setInterval(() => {
    state$.now.set(clock.now());
    void tick?.();
  }, TICK_MS);

  return () => {
    clearInterval(ticker);
  };
};

const openServerRoom = (code: string, key: string | null): Room => {
  const device = { code, pid: device$.pid.peek() };
  const state$ = createRoomState();
  const clock = createClock();
  const notify = createNotifier(state$);
  const transport = key === null ? null : createServerTransport({ code, key }, device);
  const hosting = transport && createHost({ state$, clock, transport, notify });

  return {
    code,
    isSolo: false,
    state$,
    actions: createPlayerActions({ device, state$, notify }),
    host: hosting?.host ?? null,
    start: () => {
      const disconnect = connect({
        device,
        state$,
        clock,
        paceOf: hosting ? () => HOST_PACE_MS : paceOf,
        mayAdopt: hosting?.mayAdopt,
        onSeatCount: hosting?.onSeatCount,
      });
      const stopTicking = startTicking(state$, clock, hosting?.tick);
      void hosting?.load();

      return () => {
        stopTicking();
        disconnect();
      };
    },
  };
};

const openSoloRoom = (): Room => {
  const state$ = createRoomState({ link: "live" });
  const clock = createClock();
  const { host, load, tick } = createHost({
    state$,
    clock,
    transport: createSoloTransport(),
    notify: createNotifier(state$),
  });
  const nothing = () => Promise.resolve(null);
  const actions: PlayerActions = {
    answer: nothing,
    pick: nothing,
    guess: nothing,
    finishTalk: nothing,
    rate: async value => {
      const turn = turnOnStage(state$.game.peek());
      if (turn === null) return;

      myMoves$.rating.set({ id: turn.tid, value });
      await host.actions.revealNow();
    },
  };

  return {
    code: SOLO_CODE,
    isSolo: true,
    state$,
    actions,
    host,
    start: () => {
      void load();
      return startTicking(state$, clock, tick);
    },
  };
};

export const openRoom = (code: string, key: string | null) =>
  code === SOLO_CODE ? openSoloRoom() : openServerRoom(code, key);

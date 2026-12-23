import { observable, type Observable } from "@legendapp/state";

import { newGame, NO_SIGNALS } from "@/modules/game";
import type { RoomState } from "@/modules/room/room.types";

const NOTICE_MS = 3500;

export const createRoomState = (initial: Partial<RoomState> = {}) =>
  observable<RoomState>({
    link: "connecting",
    game: newGame(),
    signals: NO_SIGNALS,
    seatsTaken: 0,
    me: null,
    now: Date.now(),
    notice: null,
    ...initial,
  });

export type Notify = (text: string) => void;

export const createNotifier = (state$: Observable<RoomState>): Notify => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return text => {
    clearTimeout(timer);
    state$.notice.set(text);
    timer = setTimeout(() => {
      state$.notice.set(null);
    }, NOTICE_MS);
  };
};

import type { Observable } from "@legendapp/state";

import type { Saved } from "@/api/host";
import { ApiError } from "@/api/lib/client";
import type { Game } from "@/modules/game";
import type { Clock } from "@/modules/room/clock";
import { withStamp } from "@/modules/room/host/with-stamp";
import type { Notify } from "@/modules/room/room-state";
import type { RoomState } from "@/modules/room/room.types";
import { formatError } from "@/utils/format-error";

const RETRY_AFTER_MS = 2000;

interface SaverOptions {
  state$: Observable<RoomState>;
  clock: Pick<Clock, "now">;
  saveGame: (game: Game) => Promise<Saved>;
  notify: Notify;
}

const mayPass = (error: unknown) => !(error instanceof ApiError) || error.status === 429 || error.status >= 500;

export const createSaver = ({ state$, clock, saveGame, notify }: SaverOptions) => {
  const ownSaves = new Set<number>();
  let changes = 0;
  let isSaving = false;
  let hasUnsaved = false;
  let isFailing = false;
  let retryAt = 0;

  const game = () => state$.game.peek();

  const receive = (saved: Saved) => {
    isFailing = false;
    if (saved.type === "saved") {
      state$.game.set({ ...withStamp(game(), saved.stamp), rev: saved.rev });
      return;
    }

    // why: on a weak network a save can land and its reply get lost, and then the newer game is this phone's own.
    if (ownSaves.has(saved.game.ts)) {
      state$.game.set({ ...game(), rev: saved.game.rev });
      hasUnsaved = true;
      return;
    }

    changes += 1;
    state$.game.set(saved.game);
    notify("تحدّثت اللعبة من جهاز ثاني");
  };

  const fail = (error: unknown) => {
    if (!isFailing) notify(`ما انحفظ: ${formatError(error)}`);
    isFailing = true;
    hasUnsaved = mayPass(error);
    retryAt = clock.now() + RETRY_AFTER_MS;
  };

  const flush = async (): Promise<void> => {
    if (isSaving || !hasUnsaved) return;

    isSaving = true;
    hasUnsaved = false;
    try {
      const sent = game();
      ownSaves.add(sent.ts);
      receive(await saveGame(sent));
    } catch (error) {
      fail(error);
      return;
    } finally {
      isSaving = false;
    }
    await flush();
  };

  return {
    changeCount: () => changes,
    commit: (next: Game) => {
      changes += 1;
      state$.game.set({ ...next, rev: game().rev, ts: clock.now() });
      hasUnsaved = true;
      void flush();
    },
    retry: () => {
      if (clock.now() >= retryAt) void flush();
    },
    isSettled: () => !isSaving && !hasUnsaved,
  };
};

export type Saver = ReturnType<typeof createSaver>;

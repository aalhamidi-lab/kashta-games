import type { Observable } from "@legendapp/state";

import type { Settings } from "@/modules/content";
import { reseated, restartGame } from "@/modules/game";
import type { Saver } from "@/modules/room/host/saver";
import type { Notify } from "@/modules/room/room-state";
import type { HostState, HostTransport, RoomState } from "@/modules/room/room.types";
import { formatError } from "@/utils/format-error";

interface KeeperOptions {
  state$: Observable<RoomState>;
  host$: Observable<HostState>;
  transport: HostTransport;
  saver: Saver;
  notify: Notify;
}

export const createKeeper = ({ state$, host$, transport, saver, notify }: KeeperOptions) => {
  let isLoading = false;
  let settingsSaved: Promise<unknown> = Promise.resolve();

  const game = () => state$.game.peek();
  const settings = () => host$.content.settings.peek();

  // why: players' phones read the names, the seats and the title from the game itself.
  const publish = () => {
    const next = reseated(game(), host$.seats.peek(), settings());
    if (next !== null) saver.commit(next);
  };

  const load = async () => {
    if (isLoading) return;

    isLoading = true;
    try {
      const loaded = await transport.load();
      if (!host$.isLoaded.peek()) {
        if (loaded.game !== null) state$.game.set(loaded.game);
        host$.content.set(loaded.content);
      }
      host$.seats.set(loaded.seats);
      publish();
      host$.isLoaded.set(true);
    } catch {
      // why: the next snapshot from the server asks again, and the screen still says it is connecting.
    } finally {
      isLoading = false;
    }
  };

  const attempt = async (work: () => Promise<unknown>) => {
    try {
      await work();
      return true;
    } catch (error) {
      notify(formatError(error));
      return false;
    }
  };

  const changeSeats = (change: () => Promise<unknown>) =>
    attempt(async () => {
      await change();
      await load();
    });

  return {
    load,
    onSeatCount: (count: number) => {
      if (!host$.isLoaded.peek() || count !== host$.seats.peek().length) void load();
    },
    actions: {
      changeSettings: (change: Partial<Settings>) => {
        host$.content.settings.set({ ...settings(), ...change });
        publish();
        settingsSaved = settingsSaved.then(() => attempt(() => transport.saveSettings(settings())));
      },
      addGuest: (name: string) => changeSeats(() => transport.addGuest(name)),
      removeSeat: (pid: string) => changeSeats(() => transport.removeSeat(pid)),
      clearSeats: () => changeSeats(() => transport.clearSeats()),
      restart: () =>
        attempt(async () => {
          await transport.clearSeats();
          host$.seats.set([]);
          saver.commit(restartGame(settings()));
          notify("بدأت لعبة جديدة ✓");
        }),
    },
  };
};

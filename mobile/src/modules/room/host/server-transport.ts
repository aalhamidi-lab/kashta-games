import {
  addGuest,
  clearSeats,
  fetchAnswers,
  fetchHost,
  fetchRatings,
  removeSeat,
  saveGame,
  saveSecret,
  saveSettings,
  type HostPass,
} from "@/api/host";
import { ApiError } from "@/api/lib/client";
import { fetchRoom, type Device } from "@/api/room";
import { NO_SIGNALS } from "@/modules/game";
import type { HostTransport } from "@/modules/room/room.types";
import { hostedRoomsActions } from "@/stores/hosted-rooms-store";
import { library$ } from "@/stores/library-store";

export const createServerTransport = (pass: HostPass, device: Device): HostTransport => {
  // why: the server refuses a key only once its room is gone, so this phone goes on without it.
  const withPass = async <Reply>(send: (pass: HostPass) => Promise<Reply>) => {
    try {
      return await send(pass);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) hostedRoomsActions.forget(pass.code);
      throw error;
    }
  };

  return {
    load: async () => {
      const { rawContent, ...loaded } = await withPass(fetchHost);
      library$.rawContent.set(rawContent);
      return loaded;
    },
    saveGame: game => withPass(current => saveGame(current, game)),
    saveSecret: secret => withPass(current => saveSecret(current, secret)),
    saveSettings: settings => withPass(current => saveSettings(current, settings)),
    answersTo: qid => withPass(current => fetchAnswers(current, qid)),
    ratingsFor: tid => withPass(current => fetchRatings(current, tid)),
    outcomeOf: async rid => {
      const { signals } = await fetchRoom(device);
      return signals.subject === rid ? signals : NO_SIGNALS;
    },
    addGuest: name => withPass(current => addGuest(current, name)),
    removeSeat: pid => withPass(current => removeSeat(current, pid)),
    clearSeats: () => withPass(clearSeats),
  };
};

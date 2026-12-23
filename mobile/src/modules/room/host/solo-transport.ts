import type { HostTransport } from "@/modules/room/room.types";
import { libraryBank } from "@/stores/library-store";
import { myMoves$ } from "@/stores/my-moves-store";
import { solo$ } from "@/stores/solo-store";

const HOST_NAME = "المضيف";

const DONE = Promise.resolve();

export const createSoloTransport = (): HostTransport => ({
  load: () =>
    Promise.resolve({
      content: { bank: { ...libraryBank(), images: [] }, settings: solo$.settings.peek() },
      game: solo$.game.peek(),
      seats: solo$.names.peek().map(name => ({ pid: name, name, manual: true })),
    }),
  saveGame: game => {
    solo$.game.set(game);
    return Promise.resolve({ type: "saved", rev: 0, stamp: {} });
  },
  saveSecret: () => DONE,
  saveSettings: settings => {
    solo$.settings.set(settings);
    return DONE;
  },
  answersTo: () => Promise.resolve([]),
  ratingsFor: tid => {
    const rating = myMoves$.rating.peek();
    return Promise.resolve(rating?.id === tid ? [{ name: HOST_NAME, v: rating.value }] : []);
  },
  outcomeOf: () => Promise.resolve({ winner: null, right: [] }),
  addGuest: name => {
    if (solo$.names.peek().includes(name)) return Promise.reject(new Error("الاسم مأخوذ، اكتب اسم ثاني"));
    solo$.names.set(names => [...names, name]);
    return DONE;
  },
  removeSeat: pid => {
    solo$.names.set(names => names.filter(name => name !== pid));
    return DONE;
  },
  clearSeats: () => {
    solo$.names.set([]);
    return DONE;
  },
});

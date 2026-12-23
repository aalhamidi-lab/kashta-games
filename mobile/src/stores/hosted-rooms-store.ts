import { observable } from "@legendapp/state";

import type { NewRoom } from "@/api/room";
import { persist } from "@/lib/storage";

const MAX_REMEMBERED = 20;

interface HostedRoomsState {
  rooms: NewRoom[];
}

const initialState = (): HostedRoomsState => ({ rooms: [] });

export const hostedRooms$ = observable<HostedRoomsState>(initialState());

// why: a room key only runs one party game and the server drops the room after 30 idle days, so it is no keychain secret.
persist(hostedRooms$, "hosted-rooms");

export const hostKeyOf = (code: string) => hostedRooms$.rooms.get().find(room => room.code === code)?.key ?? null;

export const hostedRoomsActions = {
  remember: (room: NewRoom) => {
    hostedRooms$.rooms.set(rooms => [room, ...rooms].slice(0, MAX_REMEMBERED));
  },

  forget: (code: string) => {
    hostedRooms$.rooms.set(rooms => rooms.filter(room => room.code !== code));
  },
};

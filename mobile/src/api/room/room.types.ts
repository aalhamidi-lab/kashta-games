import type { Game, Signals } from "@/modules/game";

export interface Device {
  code: string;
  pid: string;
}

export interface ClockReading {
  offset: number;
  roundTrip: number;
}

export interface RoomSnapshot {
  clock: ClockReading;
  game: Game | null;
  signals: Signals;
  seatsTaken: number;
  me: string | null;
}

export interface NewRoom {
  code: string;
  key: string;
}

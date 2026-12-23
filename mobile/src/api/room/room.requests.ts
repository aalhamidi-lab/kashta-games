import { api, BASE_URL } from "@/api/lib/client";
import type { Device, NewRoom, RoomSnapshot } from "@/api/room/room.types";
import { newGame, subjectOf, type Game, type Winner } from "@/modules/game";

const POLL_TIMEOUT_MS = 8000;

interface RoomResponse {
  now: number;
  game: Partial<Game> | null;
  seats: number;
  answered: string[];
  tried: string[];
  rated: string[];
  done: boolean;
  winner: Winner | null;
  right?: string[];
  me?: { name: string } | null;
}

interface Verdict {
  correct: boolean;
  won: boolean;
  winner: Winner | null;
}

interface Guess extends Verdict {
  left: number;
}

const headersFor = ({ code }: Pick<Device, "code">) => ({ "x-room": code });

export const imageUrl = (id: string) => `${BASE_URL}/api/img/${encodeURIComponent(id)}`;

export const createRoom = () => api.post<NewRoom>("/api/room");

export const fetchRoom = async (device: Device, signal?: AbortSignal): Promise<RoomSnapshot> => {
  const sentAt = Date.now();
  const room = await api.get<RoomResponse>("/api/state", {
    headers: headersFor(device),
    query: { pid: device.pid },
    signal,
    retries: 0,
    timeoutMs: POLL_TIMEOUT_MS,
  });
  const receivedAt = Date.now();
  const game = room.game && { ...newGame(), ...room.game };

  return {
    clock: { offset: Math.round(room.now - (sentAt + receivedAt) / 2), roundTrip: receivedAt - sentAt },
    game,
    signals: {
      subject: game && subjectOf(game),
      answered: room.answered.length,
      tried: room.tried.length,
      rated: room.rated.length,
      finished: room.done,
      winner: room.winner,
      right: room.right ?? [],
    },
    seatsTaken: room.seats,
    me: room.me?.name ?? null,
  };
};

const send = <T = unknown>(path: string, { code, pid }: Device, body: Record<string, unknown>) =>
  api.post<T>(path, { pid, ...body }, { headers: headersFor({ code }) });

export const joinRoom = ({ name, ...device }: Device & { name: string }) => send("/api/join", device, { name });

export const sendAnswer = (device: Device, qid: string, i: number) => send("/api/answer", device, { qid, i });

export const sendPick = (device: Device, rid: string, i: number) => send<Verdict>("/api/fast", device, { rid, i });

export const sendGuess = (device: Device, rid: string, a: string) => send<Guess>("/api/puz", device, { rid, a });

export const sendTalkDone = (device: Device, tid: string) => send("/api/done", device, { tid });

export const sendRating = (device: Device, tid: string, v: number) => send("/api/rate", device, { tid, v });

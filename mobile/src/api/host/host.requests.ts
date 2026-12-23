import type { HostOverview, HostPass, Saved, Stamp } from "@/api/host/host.types";
import { api, ApiError } from "@/api/lib/client";
import { parseSettings, readContent, type Settings } from "@/modules/content";
import { newGame, type Answer, type Game, type Rating, type Seat, type Secret } from "@/modules/game";
import { isRecord, recordOf } from "@/utils/json";

interface HostResponse {
  content: Record<string, unknown>;
  cfg: unknown;
  game: Partial<Game> | null;
  seats: Seat[];
  answers?: Answer[];
  ratings?: Rating[];
}

const headersFor = ({ code, key }: HostPass) => ({ "x-room": code, "x-key": key });

const readHost = (pass: HostPass, query?: { qid: string } | { tid: string }) =>
  api.get<HostResponse>("/api/host", { headers: headersFor(pass), query });

export const fetchHost = async (pass: HostPass): Promise<HostOverview> => {
  const { content: rawContent, cfg, game, seats } = await readHost(pass);
  const { bank, settings } = readContent(rawContent);
  return {
    rawContent,
    content: { bank, settings: parseSettings(cfg, settings) },
    game: game && { ...newGame(), ...game },
    seats,
  };
};

export const fetchAnswers = async (pass: HostPass, qid: string) => (await readHost(pass, { qid })).answers ?? [];

export const fetchRatings = async (pass: HostPass, tid: string) => (await readHost(pass, { tid })).ratings ?? [];

const newerGameIn = (error: unknown): Game | null => {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  const { game } = recordOf(error.body);
  return isRecord(game) ? { ...newGame(), ...game } : null;
};

export const saveGame = async (pass: HostPass, game: Game): Promise<Saved> => {
  try {
    const { rev, stamp } = await api.put<{ rev: number; stamp: Stamp }>(
      "/api/game",
      { game, base: game.rev ?? 0 },
      { headers: headersFor(pass) }
    );
    return { type: "saved", rev, stamp };
  } catch (error) {
    const newer = newerGameIn(error);
    if (newer === null) throw error;
    return { type: "outdated", game: newer };
  }
};

export const saveSecret = (pass: HostPass, secret: Secret) =>
  api.put("/api/secret", secret, { headers: headersFor(pass) });

export const saveSettings = (pass: HostPass, cfg: Settings) =>
  api.put("/api/cfg", { cfg }, { headers: headersFor(pass) });

export const addGuest = (pass: HostPass, name: string) =>
  api.post("/api/manual", { name }, { headers: headersFor(pass) });

export const removeSeat = (pass: HostPass, pid: string) =>
  api.post("/api/kick", { pid }, { headers: headersFor(pass) });

export const clearSeats = (pass: HostPass) => api.delete("/api/players", { headers: headersFor(pass) });

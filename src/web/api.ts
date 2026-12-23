import * as v from "valibot";

import { BankSchema } from "#content/schema.ts";
import { SettingsSchema } from "#game/index.ts";
import { HomeSchema } from "#protocol/messages.ts";

export class RequestError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(reason);
    this.name = "RequestError";
    this.reason = reason;
  }
}

const FailureSchema = v.fallback(v.object({ error: v.string() }), { error: "unknown" });

const request = async (path: string, init: RequestInit) => {
  const response = await fetch(`/api/${path}`, { cache: "no-store", ...init }).catch(() => {
    throw new RequestError("offline");
  });
  const answer: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(v.parse(FailureSchema, answer).error);
  return answer;
};

const asJson = (body: unknown): RequestInit =>
  body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } };

export const send = (method: string, path: string, body?: unknown) => request(path, { method, ...asJson(body) });

export const upload = (path: string, file: Blob) =>
  request(path, { method: "POST", body: file, headers: { "content-type": file.type } });

export const visit = async (isPlaying: boolean) => v.parse(HomeSchema, await send("POST", "visit", { isPlaying }));

const RoomSchema = v.object({ code: v.string() });

export const openRoom = async () => v.parse(RoomSchema, await send("POST", "rooms"));

const PlayableSchema = v.object({ bank: BankSchema, settings: SettingsSchema });

export const fetchBank = async () => v.parse(PlayableSchema, await send("GET", "bank"));

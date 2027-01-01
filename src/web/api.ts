import * as v from "valibot";

import { BankSchema } from "#content/schema.ts";
import { SettingsSchema } from "#game/index.ts";
import { HomeSchema } from "#protocol/messages.ts";
import { hearCredit } from "#web/credit.ts";

export class RequestError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(reason);
    this.name = "RequestError";
    this.reason = reason;
  }
}

const FailureSchema = v.fallback(v.object({ error: v.string() }), { error: "unknown" });

const PATIENCE_MS = 15_000;
// why: pictures travel slowly over a weak connection, and moving the old site's content means moving its pictures.
const LONG_PATIENCE_MS = 120_000;
// why: the questions that came with the page are ready, so one phone in the desert waits only a little for newer ones.
const SHORT_PATIENCE_MS = 5000;

// why: AbortSignal.timeout does the same, but the browsers of older televisions do not have it.
const endsAfter = (patience: number) => {
  const controller = new AbortController();
  window.setTimeout(() => controller.abort(), patience);
  return controller.signal;
};

const request = async (path: string, init: RequestInit, patience = PATIENCE_MS) => {
  const limits: RequestInit = { cache: "no-store", signal: endsAfter(patience) };
  const response = await fetch(`/api/${path}`, { ...limits, ...init }).catch(() => {
    throw new RequestError("offline");
  });
  const answer: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(v.parse(FailureSchema, answer).error);
  return answer;
};

const asJson = (body: unknown): RequestInit =>
  body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } };

export const send = (method: string, path: string, body?: unknown) => request(path, { method, ...asJson(body) });

export const sendSlowly = (method: string, path: string) => request(path, { method }, LONG_PATIENCE_MS);

export const upload = (path: string, file: Blob) =>
  request(path, { method: "POST", body: file, headers: { "content-type": file.type } }, LONG_PATIENCE_MS);

export const visit = async (isPlaying: boolean) => {
  const home = v.parse(HomeSchema, await send("POST", "visit", { isPlaying }));
  hearCredit(home.credit);
  return home;
};

const RoomSchema = v.object({ code: v.string() });

export const openRoom = async () => v.parse(RoomSchema, await send("POST", "rooms"));

export const changeCode = async (current: string, code: string, isClosingOld: boolean) => {
  await send("PUT", `rooms/${current}/code`, { code, isClosingOld });
};

export const changeKey = async (code: string, key: string | null) => {
  await send("PUT", `rooms/${code}/key`, { key });
};

export const PlayableSchema = v.object({ bank: BankSchema, settings: SettingsSchema });

export const fetchBank = async () => v.parse(PlayableSchema, await request("bank", {}, SHORT_PATIENCE_MS));

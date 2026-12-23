import * as v from "valibot";

import type { Env } from "#server/env.ts";
import type { Failure } from "#server/http.ts";
import { plainPin } from "#server/owner-session.ts";

export interface Picture {
  type: string;
  bytes: ArrayBuffer;
}

// what: the site this one replaces. `content` is null when its owner never changed anything.
export interface OldSiteSource {
  imagesAtOnce: number;
  content: () => Promise<unknown>;
  image: (id: string) => Promise<Picture | null>;
}

export class OldSiteError extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super(failure);
    this.name = "OldSiteError";
    this.failure = failure;
  }
}

// why: one request to a free Worker may make only 50 calls outside, and each picture is one of them.
const IMAGES_FROM_NETWORK = 40;
// why: the database hands a picture over as a list of numbers, which takes many times its size in memory.
const IMAGES_FROM_DATABASE = 6;

const FAILURES: Record<number, Failure> = { 401: "wrongPin", 429: "tooMany" };
const AnswerSchema = v.object({ content: v.unknown() });

const fromNetwork = (address: string, pin: string): OldSiteSource => ({
  imagesAtOnce: IMAGES_FROM_NETWORK,
  content: async () => {
    const response = await fetch(`${address}/api/host`, { headers: { "x-pin": encodeURIComponent(plainPin(pin)) } });
    if (!response.ok) throw new OldSiteError(FAILURES[response.status] ?? "oldSiteSilent");
    return v.parse(AnswerSchema, await response.json()).content;
  },
  image: async id => {
    const response = await fetch(`${address}/api/img/${encodeURIComponent(id)}`);
    if (!response.ok) return null;
    return { type: response.headers.get("content-type") ?? "image/jpeg", bytes: await response.arrayBuffer() };
  },
});

const TextRowSchema = v.nullable(v.object({ v: v.string() }));
const BytesRowSchema = v.nullable(
  v.object({ v: v.union([v.instance(ArrayBuffer), v.array(v.number())]), n: v.literal(0) })
);

// why: once this site is deployed over the old one, its database is still attached and there is nobody to ask online.
export const fromDatabase = (database: D1Database): OldSiteSource => {
  const row = (key: string) => database.prepare("SELECT v, n FROM kv WHERE k = ?").bind(key).first();
  return {
    imagesAtOnce: IMAGES_FROM_DATABASE,
    content: async () => {
      const saved = v.parse(TextRowSchema, await row("content"));
      return saved === null ? null : (JSON.parse(saved.v) as unknown);
    },
    image: async id => {
      const saved = v.safeParse(BytesRowSchema, await row(`img/${id}`));
      if (!saved.success || saved.output === null) return null;
      const { v: bytes } = saved.output;
      return { type: "image/jpeg", bytes: bytes instanceof ArrayBuffer ? bytes : Uint8Array.from(bytes).buffer };
    },
  };
};

export const hasOldSite = ({ OLD_SITE = "", OLD_DATABASE }: Env) => OLD_DATABASE !== undefined || OLD_SITE !== "";

export const oldSiteFor = (env: Env, pin: string): OldSiteSource | null => {
  const { OLD_SITE = "", OLD_DATABASE, ADMIN_PIN = "" } = env;
  if (OLD_DATABASE !== undefined) return fromDatabase(OLD_DATABASE);
  return OLD_SITE === "" ? null : fromNetwork(OLD_SITE, plainPin(pin) === "" ? ADMIN_PIN : pin);
};

import * as v from "valibot";

import { SegmentsSchema } from "#content/schema.ts";
import { CommandSchema, type GameView, type Refusal } from "#game/index.ts";
import { isKey, LONGEST_CODE } from "#protocol/codes.ts";
import { InkSchema } from "#protocol/ink.ts";

// why: raise this whenever the messages below change shape, so an old open page reloads instead of misreading them.
export const PROTOCOL = 26;

export const PING = "ping";
export const PONG = "pong";

export const CLOSE = {
  noRoom: 4404,
  noDevice: 4401,
  locked: 4403,
  wrongKey: 4409,
  sentOut: 4410,
  // why: one more wrong guess shuts the door for a while, and a guest who only mistyped should know it.
  lastRoom: 4414,
  lastKey: 4419,
  oldPage: 4426,
  tooFast: 4429,
  tooMany: 4430,
  crowded: 4503,
} as const;

export const MAX_MESSAGE = 10_000;
const LONGEST_ID = 40;

export const ClientMessageSchema = v.variant("type", [
  v.object({
    type: v.literal("do"),
    id: v.pipe(v.string(), v.minLength(1), v.maxLength(LONGEST_ID)),
    // why: a move that cannot be read still needs an answer, or the phone would send it again and again.
    command: v.fallback(v.nullable(CommandSchema), null),
  }),
  v.object({ type: v.literal("time"), sentAt: v.pipe(v.number(), v.finite()) }),
  // why: a browser keeps a page silent until it is touched, and such a television must not speak for the room.
  v.object({ type: v.literal("voice") }),
  // why: messages arrive in order, so after this one no earlier tap of the same phone can follow for a closing question.
  v.object({ type: v.literal("settled"), ask: v.pipe(v.string(), v.minLength(1), v.maxLength(LONGEST_ID)) }),
  InkSchema,
]);

export type ClientMessage = v.InferOutput<typeof ClientMessageSchema>;

// why: the server builds these from the same types and the protocol number matched, so the outline is enough.
const isObject = (value: unknown) => typeof value === "object" && value !== null;

const WatchersSchema = v.object({ phones: v.number(), screens: v.number() });

export type Watchers = v.InferOutput<typeof WatchersSchema>;

export const ServerMessageSchema = v.variant("type", [
  // what: a view, the code and number to show, and whether this phone or screen plays the nasheed for the whole room.
  v.object({
    type: v.literal("view"),
    view: v.custom<GameView>(isObject),
    code: v.string(),
    key: v.nullable(v.string()),
    watchers: WatchersSchema,
    isSpeaker: v.boolean(),
  }),
  v.object({
    type: v.literal("ack"),
    id: v.string(),
    refusal: v.custom<Refusal | null>(value => value === null || typeof value === "string"),
  }),
  v.object({ type: v.literal("time"), sentAt: v.number(), now: v.number() }),
  InkSchema,
]);

export type ServerMessage = v.InferOutput<typeof ServerMessageSchema>;

// what: the last line of every page, as the owner wrote it. An empty one is not shown.
export const MAX_CREDIT = 60;
export const CreditSchema = v.pipe(v.string(), v.trim(), v.maxLength(MAX_CREDIT));

export const HomeSchema = v.object({
  online: v.number(),
  title: v.string(),
  tagline: v.string(),
  removed: SegmentsSchema,
  credit: v.optional(CreditSchema, ""),
});

export type Home = v.InferOutput<typeof HomeSchema>;

// why: a code that belongs to an old game of the same host is taken over only after asking them.
export const CodeChangeSchema = v.object({
  code: v.pipe(v.string(), v.maxLength(LONGEST_CODE)),
  isClosingOld: v.boolean(),
});

export const KeyChangeSchema = v.object({ key: v.nullable(v.pipe(v.string(), v.check(isKey))) });

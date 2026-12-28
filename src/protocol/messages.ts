import * as v from "valibot";

import { SegmentsSchema } from "#content/schema.ts";
import { CommandSchema, type GameView, type Refusal } from "#game/index.ts";

// why: raise this whenever the messages below change shape, so an old open page reloads instead of misreading them.
export const PROTOCOL = 16;

export const PING = "ping";
export const PONG = "pong";

export const CLOSE = {
  noRoom: 4404,
  noDevice: 4401,
  oldPage: 4426,
  tooFast: 4429,
  crowded: 4503,
} as const;

const ROOM_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 5;

export const newCode = (random: () => number) =>
  Array.from({ length: CODE_LENGTH }, () => ROOM_LETTERS.charAt(Math.floor(random() * ROOM_LETTERS.length))).join("");

export const isCode = (text: string) =>
  text.length === CODE_LENGTH && Array.from(text).every(letter => ROOM_LETTERS.includes(letter));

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
  // why: messages arrive in order, so after this one no earlier tap of the same phone can follow for a closing question.
  v.object({ type: v.literal("settled"), ask: v.pipe(v.string(), v.minLength(1), v.maxLength(LONGEST_ID)) }),
]);

export type ClientMessage = v.InferOutput<typeof ClientMessageSchema>;

// why: the server builds these from the same types and the protocol number matched, so the outline is enough.
const isObject = (value: unknown) => typeof value === "object" && value !== null;

export const ServerMessageSchema = v.variant("type", [
  // what: a view, and whether this is the one phone or screen that plays the nasheed for the whole room.
  v.object({ type: v.literal("view"), view: v.custom<GameView>(isObject), isSpeaker: v.boolean() }),
  v.object({
    type: v.literal("ack"),
    id: v.string(),
    refusal: v.custom<Refusal | null>(value => value === null || typeof value === "string"),
  }),
  v.object({ type: v.literal("time"), sentAt: v.number(), now: v.number() }),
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

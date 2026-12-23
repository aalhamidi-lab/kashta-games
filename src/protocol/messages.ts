import * as v from "valibot";

import { CommandSchema, type GameView, type Refusal } from "#game/index.ts";

// why: raise this whenever the messages below change shape, so an old open page reloads instead of misreading them.
export const PROTOCOL = 1;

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

export const MAX_MESSAGE = 4096;
const LONGEST_ID = 40;

export const ClientMessageSchema = v.variant("type", [
  v.object({
    type: v.literal("do"),
    id: v.pipe(v.string(), v.minLength(1), v.maxLength(LONGEST_ID)),
    command: CommandSchema,
  }),
  v.object({ type: v.literal("time"), sentAt: v.pipe(v.number(), v.finite()) }),
]);

export type ClientMessage = v.InferOutput<typeof ClientMessageSchema>;

export type ServerMessage =
  | { type: "view"; view: GameView }
  | { type: "ack"; id: string; refusal: Refusal | null }
  | { type: "time"; sentAt: number; now: number };

export interface Home {
  online: number;
  title: string;
  tagline: string;
}

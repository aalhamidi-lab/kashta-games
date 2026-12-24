import * as v from "valibot";

import type { GameView } from "#game/index.ts";
import { ClientMessageSchema, MAX_MESSAGE, type ServerMessage } from "#protocol/messages.ts";

const SILENT_MS = 40_000;
const MOST_PHONES = 120;
const BURST = { most: 80, within: 10_000 } as const;

const PhoneSchema = v.object({ device: v.string(), connectedAt: v.number() });
type Phone = v.InferOutput<typeof PhoneSchema>;

export const parseMessage = (raw: string | ArrayBuffer) => {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE) return null;
  try {
    const parsed = v.safeParse(ClientMessageSchema, JSON.parse(raw));
    return parsed.success ? parsed.output : null;
  } catch {
    return null;
  }
};

export const deviceOn = (socket: WebSocket) => v.parse(PhoneSchema, socket.deserializeAttachment()).device;

export const send = (socket: WebSocket, message: ServerMessage) => {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
};

export class Phones {
  private readonly ctx: DurableObjectState;
  private readonly bursts = new Map<WebSocket, { since: number; count: number }>();
  private readonly shown = new Map<WebSocket, string>();

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  accept(socket: WebSocket, device: string) {
    this.ctx.acceptWebSocket(socket, [device]);
    socket.serializeAttachment({ device, connectedAt: Date.now() } satisfies Phone);
  }

  all() {
    return this.ctx.getWebSockets();
  }

  isFull() {
    return this.all().length >= MOST_PHONES;
  }

  // why: a phone that lost its battery never says goodbye, so one that stopped its pings no longer counts.
  live(leaving?: WebSocket): ReadonlySet<string> {
    const now = Date.now();
    const isAlive = (socket: WebSocket) => {
      const { connectedAt } = v.parse(PhoneSchema, socket.deserializeAttachment());
      const heardAt = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? connectedAt;
      return now - Math.max(heardAt, connectedAt) < SILENT_MS;
    };
    const open = this.all().filter(socket => socket !== leaving && socket.readyState === WebSocket.OPEN);
    return new Set(open.filter(isAlive).map(deviceOn));
  }

  isFlooding(socket: WebSocket) {
    const now = Date.now();
    const burst = this.bursts.get(socket);
    const current = burst === undefined || now - burst.since > BURST.within ? { since: now, count: 0 } : burst;
    this.bursts.set(socket, { ...current, count: current.count + 1 });
    return current.count >= BURST.most;
  }

  // why: most of what one person does changes nothing on the other phones, and those are left in peace.
  show(socket: WebSocket, view: GameView) {
    const message = JSON.stringify({ type: "view", view } satisfies ServerMessage);
    if (socket.readyState !== WebSocket.OPEN || this.shown.get(socket) === message) return;
    this.shown.set(socket, message);
    socket.send(message);
  }

  forget(socket: WebSocket) {
    this.bursts.delete(socket);
    this.shown.delete(socket);
  }
}

import * as v from "valibot";

import { ClientMessageSchema, MAX_MESSAGE, type ServerMessage, type Watchers } from "#protocol/messages.ts";

const SILENT_MS = 40_000;
const MOST_PHONES = 120;
const BURST = { most: 80, within: 10_000 } as const;

const PhoneSchema = v.object({
  device: v.string(),
  connectedAt: v.number(),
  isScreen: v.boolean(),
  hasVoice: v.boolean(),
});
type Phone = v.InferOutput<typeof PhoneSchema>;
type Shown = Omit<Extract<ServerMessage, { type: "view" }>, "type">;

export const parseMessage = (raw: string | ArrayBuffer) => {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE) return null;
  try {
    const parsed = v.safeParse(ClientMessageSchema, JSON.parse(raw));
    return parsed.success ? parsed.output : null;
  } catch {
    return null;
  }
};

const phoneOn = (socket: WebSocket) => v.parse(PhoneSchema, socket.deserializeAttachment());
export const deviceOn = (socket: WebSocket) => phoneOn(socket).device;

export const send = (socket: WebSocket, message: ServerMessage) => {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
};

export class Phones {
  private readonly ctx: DurableObjectState;
  private readonly bursts = new Map<WebSocket, { since: number; count: number }>();
  private readonly shown = new Map<WebSocket, string>();
  private readonly gone = new WeakSet<WebSocket>();

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
  }

  accept(socket: WebSocket, device: string, isScreen: boolean) {
    this.ctx.acceptWebSocket(socket, [device]);
    socket.serializeAttachment({ device, connectedAt: Date.now(), isScreen, hasVoice: false } satisfies Phone);
  }

  giveVoice(socket: WebSocket) {
    socket.serializeAttachment({ ...phoneOn(socket), hasVoice: true } satisfies Phone);
  }

  all() {
    return this.ctx.getWebSockets();
  }

  isFull() {
    return this.all().length >= MOST_PHONES;
  }

  devices(): ReadonlySet<string> {
    return new Set(this.live().map(deviceOn));
  }

  // why: one phone may have the page open twice, and it is still one.
  watchers(playing: ReadonlySet<string>): Watchers {
    const others = this.live()
      .map(phoneOn)
      .filter(({ device }) => !playing.has(device));
    const phones = new Set(others.filter(({ isScreen }) => !isScreen).map(({ device }) => device));
    const screens = new Set(others.map(({ device }) => device).filter(device => !phones.has(device)));
    return { phones: phones.size, screens: screens.size };
  }

  shutOut(reasonFor: (device: string) => number | null) {
    for (const socket of this.all()) {
      const reason = socket.readyState === WebSocket.OPEN ? reasonFor(deviceOn(socket)) : null;
      if (reason === null) continue;
      this.forget(socket);
      socket.close(reason);
    }
  }

  // why: one song out of two phones is noise. A screen whose sound is on plays it, or else the first host here.
  speaker(hosts: readonly string[]) {
    // why: a phone that came back may leave its old line open behind it, so the newest one of each counts.
    const newestFirst = this.live().toSorted((a, b) => phoneOn(b).connectedAt - phoneOn(a).connectedAt);
    const ofHosts = hosts.map(host => newestFirst.find(socket => deviceOn(socket) === host));
    const screen = newestFirst.find(socket => phoneOn(socket).isScreen && phoneOn(socket).hasVoice);
    return screen ?? ofHosts.find(socket => socket !== undefined) ?? null;
  }

  // why: a phone that lost its battery never says goodbye, so one that stopped its pings no longer counts.
  private live() {
    const now = Date.now();
    return this.all().filter(socket => {
      const { connectedAt } = phoneOn(socket);
      const heardAt = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? connectedAt;
      const isOpen = socket.readyState === WebSocket.OPEN && !this.gone.has(socket);
      return isOpen && now - Math.max(heardAt, connectedAt) < SILENT_MS;
    });
  }

  isFlooding(socket: WebSocket) {
    const now = Date.now();
    const burst = this.bursts.get(socket);
    const current = burst === undefined || now - burst.since > BURST.within ? { since: now, count: 0 } : burst;
    this.bursts.set(socket, { ...current, count: current.count + 1 });
    return current.count >= BURST.most;
  }

  // why: most of what one person does changes nothing on the other phones, and those are left in peace.
  show(socket: WebSocket, shown: Shown) {
    const message = JSON.stringify({ type: "view", ...shown } satisfies ServerMessage);
    if (socket.readyState !== WebSocket.OPEN || this.shown.get(socket) === message) return;
    this.shown.set(socket, message);
    socket.send(message);
  }

  // why: a line that is closing may still look open to the runtime.
  forget(socket: WebSocket) {
    this.gone.add(socket);
    this.bursts.delete(socket);
    this.shown.delete(socket);
  }
}

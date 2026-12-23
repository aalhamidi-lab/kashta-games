import { inject } from "vitest";

import type { Command, GameView, Refusal } from "#game/index.ts";
import { PROTOCOL, type ClientMessage, type ServerMessage } from "#protocol/messages.ts";

const PATIENCE_MS = 8000;

export const cookieFrom = (response: Response) =>
  response.headers
    .getSetCookie()
    .map(cookie => cookie.split(";")[0])
    .join("; ");

// what: one phone, talking to the real server the same way a browser does.
export class Phone {
  cookie = "";
  view: GameView | null = null;
  closed: number | null = null;
  views = 0;
  private socket: WebSocket | null = null;
  private moves = 0;
  private readonly acks = new Map<string, Refusal | null>();
  private readonly waiting = new Set<() => void>();
  readonly address = inject("address");

  async call(method: string, path: string, body?: unknown) {
    const response = await fetch(`${this.address}/api/${path}`, {
      method,
      headers: { cookie: this.cookie, "content-type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (response.headers.getSetCookie().length > 0) this.cookie = cookieFrom(response);
    return response;
  }

  async visit() {
    await this.call("POST", "visit", { isPlaying: false });
    return this;
  }

  async openRoom() {
    const { code } = (await (await this.call("POST", "rooms")).json()) as { code: string };
    return code;
  }

  async connect(code: string, protocol = PROTOCOL) {
    if (this.cookie === "") await this.visit();
    this.closed = null;
    this.view = null;
    const url = `${this.address.replace("http", "ws")}/api/rooms/${code}/live?protocol=${protocol}`;
    const socket = new WebSocket(url, { headers: { cookie: this.cookie } });
    this.socket = socket;
    socket.addEventListener("message", ({ data }) => {
      if (this.socket === socket) this.hear(String(data));
    });
    socket.addEventListener("close", ({ code: reason }) => {
      if (this.socket === socket) this.closed = reason;
      this.wake();
    });
    await this.until(() => this.view !== null || this.closed !== null);
    return this;
  }

  drop() {
    this.socket?.close();
    this.socket = null;
  }

  raw(text: string) {
    this.socket?.send(text);
  }

  async send(command: Command, id = this.nextId()) {
    this.acks.delete(id);
    this.raw(JSON.stringify({ type: "do", id, command } satisfies ClientMessage));
    await this.until(() => this.acks.has(id));
    return this.acks.get(id) ?? null;
  }

  async until(isTrue: () => boolean, patience = PATIENCE_MS) {
    const deadline = Date.now() + patience;
    await new Promise<void>((resolve, reject) => {
      const check = () => {
        if (!isTrue()) return;
        clearTimeout(timer);
        this.waiting.delete(check);
        resolve();
      };
      const timer = setTimeout(() => {
        this.waiting.delete(check);
        reject(new Error(`gave up after ${Date.now() - deadline + patience} ms: ${JSON.stringify(this.view?.stage)}`));
      }, patience);
      this.waiting.add(check);
      check();
    });
  }

  get ask() {
    const stage = this.view?.stage;
    return stage?.kind === "round" ? stage.ask : null;
  }

  private nextId() {
    this.moves += 1;
    return `m${this.moves}`;
  }

  private hear(data: string) {
    if (data === "pong") return;
    const message = JSON.parse(data) as ServerMessage;
    if (message.type === "ack") this.acks.set(message.id, message.refusal);
    if (message.type === "view") {
      this.view = message.view;
      this.views += 1;
    }
    this.wake();
  }

  private wake() {
    for (const check of this.waiting) check();
  }
}

export const newPhone = () => new Phone().visit();

export const setLiveTable = async (...names: string[]) => {
  const host = await newPhone();
  const code = await host.openRoom();
  await host.connect(code);
  const players = await Promise.all(
    names.map(async name => {
      const phone = await (await newPhone()).connect(code);
      await phone.send({ type: "join", name, isReturning: false });
      return phone;
    })
  );
  return { code, host, players };
};

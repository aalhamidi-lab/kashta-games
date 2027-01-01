import * as v from "valibot";

import { BankSchema } from "#content/schema.ts";
import type { Command, GameView, Refusal } from "#game/index.ts";
import { NO_DRAWING, withInk, type InkMessage } from "#protocol/ink.ts";
import { PROTOCOL, type ClientMessage, type ServerMessage } from "#protocol/messages.ts";

const PATIENCE_MS = 8000;

const cookieFrom = (response: Response) =>
  response.headers
    .getSetCookie()
    .map(cookie => cookie.split(";")[0])
    .join("; ");

// what: one phone, talking to the real server the same way a browser does.
export class Phone {
  cookie = "";
  view: GameView | null = null;
  code = "";
  isSpeaker = false;
  key: string | null = null;
  watchers = { phones: 0, screens: 0 };
  // why: a slow phone sends a tap late, and what it says after that is late as well.
  isSlow = false;
  closed: number | null = null;
  views = 0;
  drawing = NO_DRAWING;
  private socket: WebSocket | null = null;
  private moves = 0;
  private readonly acks = new Map<string, Refusal | null>();
  private readonly waiting = new Set<() => void>();
  readonly address: string;

  constructor(address: string) {
    this.address = address;
  }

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

  async bank() {
    return v.parse(v.object({ bank: BankSchema }), await (await this.call("GET", "bank")).json()).bank;
  }

  async openRoom() {
    const { code } = (await (await this.call("POST", "rooms")).json()) as { code: string };
    return code;
  }

  // what: asks for a code of one's own, and gives back what the server says is wrong with it, or null.
  async changeCode(from: string, code: string, isClosingOld = false) {
    const response = await this.call("PUT", `rooms/${from}/code`, { code, isClosingOld });
    return response.ok ? null : ((await response.json()) as { error: string }).error;
  }

  async changeKey(code: string, key: string | null) {
    return (await this.call("PUT", `rooms/${code}/key`, { key })).ok;
  }

  async connect(code: string, { protocol = PROTOCOL, isScreen = false, key = "" } = {}) {
    if (this.cookie === "") await this.visit();
    this.closed = null;
    this.view = null;
    this.drawing = NO_DRAWING;
    const url = `${this.address.replace("http", "ws")}/api/rooms/${code}/live?protocol=${protocol}${key === "" ? "" : `&key=${key}`}`;
    const socket = new WebSocket(isScreen ? `${url}&screen` : url, { headers: { cookie: this.cookie } });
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

  ink(message: Omit<InkMessage, "type">) {
    this.raw(JSON.stringify({ type: "ink", ...message } satisfies ClientMessage));
  }

  giveVoice() {
    this.raw(JSON.stringify({ type: "voice" } satisfies ClientMessage));
  }

  settle() {
    this.raw(JSON.stringify({ type: "settled", ask: this.ask?.id ?? "" } satisfies ClientMessage));
  }

  private nextId() {
    this.moves += 1;
    return `m${this.moves}`;
  }

  private hear(data: string) {
    if (data === "pong") return;
    const message = JSON.parse(data) as ServerMessage;
    if (message.type === "ack") this.acks.set(message.id, message.refusal);
    if (message.type === "ink") this.drawing = withInk(this.drawing, message);
    if (message.type === "view") {
      this.view = message.view;
      this.code = message.code;
      this.isSpeaker = message.isSpeaker;
      this.key = message.key;
      this.watchers = message.watchers;
      this.views += 1;
      if (this.ask?.isClosing && !this.isSlow) this.settle();
    }
    this.wake();
  }

  private wake() {
    for (const check of this.waiting) check();
  }
}

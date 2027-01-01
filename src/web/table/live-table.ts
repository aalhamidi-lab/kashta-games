import * as v from "valibot";

import type { Command } from "#game/index.ts";
import { CLOSE, PING, PONG, ServerMessageSchema, type ClientMessage, type ServerMessage } from "#protocol/messages.ts";
import { visit } from "#web/api.ts";
import { readSaved, save } from "#web/saved.ts";
import { isTouched } from "#web/sound/cues.ts";
import { addressOf } from "#web/table/address-of.ts";
import { closingAsk } from "#web/table/closing-ask.ts";
import { InkBoard } from "#web/table/ink-board.ts";
import { momentOf } from "#web/table/moment-of.ts";
import { Outbox } from "#web/table/outbox.ts";
import { PROBLEM_FOR } from "#web/table/problem-for.ts";
import { ServerClock, steadyNow } from "#web/table/server-clock.ts";
import { Store } from "#web/table/store.ts";
import { asksForKey, isMiss, isProblem, type Problem, type Table, type TableState } from "#web/table/table.ts";

const RETRY_MS = [150, 600, 1500, 3000, 5000, 8000] as const;
const LONGEST_RETRY_MS = 8000;
const WEAK_AFTER_MS = 1500;
const CHECK_MS = 1000;
const PING_EVERY_MS = 12_000;
const SILENCE_MS = 17_000;
const ANSWER_PATIENCE_MS = 5000;
const FIRST_SAMPLES_MS = [0, 150, 500] as const;
const ASLEEP_MS = 5000;
const KNOCK_MS = 4000;
const LONGEST_KNOCK_MS = 20_000;
const COOKIE_TRIES = 2;
const RELOAD_AGAIN_MS = 600_000;

const NOTHING_YET: TableState = {
  link: "connecting",
  view: null,
  code: "",
  key: null,
  watchers: { phones: 0, screens: 0 },
  isSpeaker: false,
};

export class LiveTable implements Table {
  readonly isSolo = false;
  readonly ink = new InkBoard(message => this.transmit(message));
  private readonly code: string;
  private readonly isScreen: boolean;
  private readonly store = new Store<TableState>(NOTHING_YET);
  private readonly clock: ServerClock;
  private readonly outbox = new Outbox();
  private socket: WebSocket | null = null;
  private stopVoice: () => void = () => undefined;
  private latest: Omit<TableState, "link"> | null = null;
  private key: string | null;
  private isFresh = true;
  private settledAsk = "";
  private tries = 0;
  private cookieTries = 0;
  private lostAt: number | null = null;
  private heardAt = 0;
  private pingedAt = 0;
  private hiddenAt: number | null = null;
  private watch: number | undefined;
  private retry: number | undefined;

  constructor(code: string, key: string | null, isScreen: boolean) {
    this.code = code;
    this.key = key;
    this.isScreen = isScreen;
    this.clock = new ServerClock(isScreen);
  }

  readonly subscribe = this.store.subscribe;
  readonly getState = this.store.get;
  readonly now = () => this.clock.now();

  readonly act = (command: Command) => {
    const { id, answer } = this.outbox.add(command);
    // why: on a new line this waits its turn behind what is sent again, or an old rating would replace a newer one.
    if (!this.isFresh) this.transmit({ type: "do", id, command });
    return answer;
  };

  readonly open = () => {
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("online", this.reconnect);
    // why: a socket without a network looks open until a ping goes unanswered, and that takes many seconds.
    window.addEventListener("offline", this.reconnect);
    window.addEventListener("pageshow", this.onVisibility);
    this.watch = window.setInterval(this.check, CHECK_MS);
    // why: only a screen has to say it, since a phone is heard by whoever holds it.
    if (this.isScreen) this.stopVoice = isTouched.subscribe(this.tellVoice);
    this.connect();
  };

  readonly enter = (key: string) => {
    this.key = key;
    this.latest = null;
    this.store.set(NOTHING_YET);
    this.reconnect();
  };

  readonly close = () => {
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("online", this.reconnect);
    window.removeEventListener("offline", this.reconnect);
    window.removeEventListener("pageshow", this.onVisibility);
    window.clearInterval(this.watch);
    this.stopVoice();
    this.ink.close();
    this.hangUp();
  };

  private readonly tellVoice = () => {
    if (this.isScreen && isTouched.get()) this.transmit({ type: "voice" });
  };

  private readonly onVisibility = () => {
    if (document.visibilityState === "hidden") {
      this.hiddenAt = Date.now();
      return;
    }

    // why: a phone that was locked keeps a dead connection that still looks open, so a new one is the sure way back.
    const wasAsleep = this.hiddenAt !== null && Date.now() - this.hiddenAt > ASLEEP_MS;
    this.hiddenAt = null;
    if (wasAsleep || this.socket?.readyState !== WebSocket.OPEN) this.reconnect();
  };

  private readonly reconnect = () => {
    if (isMiss(this.store.get().link)) return;
    this.tries = 0;
    this.cookieTries = 0;
    this.hangUp();
    this.clock.reset();
    this.connect();
  };

  private hangUp() {
    window.clearTimeout(this.retry);
    const { socket } = this;
    this.socket = null;
    socket?.close();
  }

  private connect() {
    const socket = new WebSocket(addressOf(this.code, this.key, this.isScreen));
    this.socket = socket;
    this.isFresh = true;
    this.settledAsk = "";
    this.heardAt = steadyNow();
    this.lostAt ??= steadyNow();
    socket.addEventListener("open", () => {
      this.heardAt = steadyNow();
      for (const wait of FIRST_SAMPLES_MS) window.setTimeout(() => this.askTime(), wait);
    });
    socket.addEventListener("message", ({ data }) => {
      if (socket === this.socket) this.hear(String(data));
    });
    socket.addEventListener("close", ({ code }) => {
      if (socket === this.socket) void this.lose(code);
    });
  }

  private hear(text: string) {
    this.heardAt = steadyNow();
    if (text === PONG) return;
    const message = v.parse(ServerMessageSchema, JSON.parse(text));

    if (message.type === "ack") this.outbox.settle(message.id, message.refusal);
    if (message.type === "view") this.take(message);
    if (message.type === "time") this.clock.hear(message.sentAt, message.now);
    if (message.type === "ink") this.ink.hear(message);
    if (message.type === "view" || message.type === "time") this.show();
  }

  // why: a clock that stopped or moved since the last question would count to this one from the wrong number.
  private take({ type: _, ...latest }: Extract<ServerMessage, { type: "view" }>) {
    this.latest = latest;
    if (this.clock.isNew(momentOf(latest.view))) this.askTime();
  }

  // why: a question shown before the clocks agree would count down from the wrong moment.
  private show() {
    if (this.latest === null || !this.clock.isSet) return;
    this.lostAt = null;
    this.tries = 0;
    this.cookieTries = 0;
    this.store.set({ link: "live", ...this.latest });
    if (this.isFresh) this.sendAgain();
    this.settle(this.latest.view);
  }

  // why: the winner is named once every phone has said that no earlier tap of its own is still on its way.
  private settle(view: TableState["view"]) {
    const closing = view === null || this.isScreen ? null : closingAsk(view);
    if (closing === null || closing.id === this.settledAsk) return;
    this.settledAsk = closing.id;
    const { socket } = this;
    window.setTimeout(() => {
      // why: on a new line the moves that got lost go first, and only then is this true again.
      if (this.socket === socket) this.transmit({ type: "settled", ask: closing.id });
    }, closing.sentAfter);
  }

  // why: a line that was gone for a moment never counted as weak, and what was on its way over it is lost all the same.
  private sendAgain() {
    this.isFresh = false;
    this.tellVoice();
    for (const { id, command } of this.outbox.waiting()) this.transmit({ type: "do", id, command });
    this.ink.sendAgain();
  }

  private async lose(reason: number) {
    this.socket = null;
    this.lostAt ??= steadyNow();
    if (reason === CLOSE.oldPage) this.renew();
    const problem = PROBLEM_FOR.get(reason);
    if (problem !== undefined && !this.isStillLocked(problem)) this.giveUp(problem);
    if (reason === CLOSE.noDevice) await this.introduce();
    if (isProblem(this.store.get().link)) return;

    const wait = RETRY_MS[this.tries] ?? LONGEST_RETRY_MS;
    this.tries += 1;
    this.retry = window.setTimeout(() => this.connect(), wait);
  }

  private async introduce() {
    this.cookieTries += 1;
    if (this.cookieTries > COOKIE_TRIES) this.giveUp("noCookies");
    else await visit(true).catch(() => null);
  }

  // why: a page that stays old after one reload comes from a cache, and reloading it forever would never end.
  private renew() {
    const reloadedAt = readSaved("reloaded-at", v.number()) ?? 0;
    this.giveUp("oldPage");
    if (Date.now() - reloadedAt < RELOAD_AGAIN_MS) return;
    save("reloaded-at", Date.now());
    window.location.reload();
  }

  private giveUp(link: Problem) {
    this.store.set({ ...this.store.get(), link });
  }

  private readonly check = () => {
    const now = steadyNow();
    const { link } = this.store.get();
    if (asksForKey(link)) this.knock(now);
    if (isProblem(link)) return;
    if (this.lostAt !== null && now - this.lostAt > WEAK_AFTER_MS && link !== "weak") {
      this.store.set({ ...this.store.get(), link: "weak" });
    }
    if (this.socket === null) return;

    if (this.isDead(this.socket, now - this.heardAt)) this.reconnect();
    else if (now - this.pingedAt > PING_EVERY_MS) this.ping(now);
    if (this.clock.isDue) this.askTime();
  };

  // why: a host may take the number off the door, and whoever waits outside is let in without touching anything.
  private knock(now: number) {
    const wait = Math.min(LONGEST_KNOCK_MS, KNOCK_MS + (now - (this.lostAt ?? now)) / 10);
    if (this.socket !== null || document.visibilityState === "hidden" || now - this.heardAt < wait) return;
    this.key = null;
    this.connect();
  }

  private isStillLocked(problem: Problem) {
    return asksForKey(this.store.get().link) && (problem === "locked" || problem === "tooMany");
  }

  // why: a weak connection may need many seconds to open, and starting over each time would never let it finish.
  private isDead({ readyState }: WebSocket, silence: number) {
    // why: after a sleep the line is often dead, and a clock that was set again is a sign of a sleep.
    if (this.clock.hasJumped) return true;
    const isUnanswered = readyState === WebSocket.OPEN && this.outbox.isStuck(ANSWER_PATIENCE_MS);
    return silence > (isUnanswered ? ANSWER_PATIENCE_MS : SILENCE_MS);
  }

  private ping(now: number) {
    this.pingedAt = now;
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(PING);
  }

  private askTime() {
    this.transmit({ type: "time", sentAt: this.clock.ask() });
  }

  private transmit(message: ClientMessage) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }
}

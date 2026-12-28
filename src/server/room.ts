import { DurableObject } from "cloudflare:workers";

import { atTable, tally, viewFor, type Command, type Settings } from "#game/index.ts";
import { CLOSE, PING, PONG, type ClientMessage } from "#protocol/messages.ts";
import { BankKeeper } from "#server/bank-keeper.ts";
import { siteOf, type Env } from "#server/env.ts";
import { randomHex } from "#server/identity.ts";
import { deviceOn, parseMessage, Phones, send } from "#server/phones.ts";
import {
  catchUp,
  contextFor,
  expiresAt,
  isReadable,
  newRecord,
  receive,
  wakeAt,
  type Moment,
  type RoomRecord,
  type Tools,
} from "#server/room-record.ts";

export const DEVICE_HEADER = "x-device";
const ID_BYTES = 6;

const DRAWING: ReadonlySet<string> = new Set<Command["type"]>(["segment", "startRound", "draw"]);

type MoveMessage = Extract<ClientMessage, { type: "do" }>;

export class Room extends DurableObject<Env> {
  private readonly phones: Phones;
  private readonly keeper: BankKeeper;
  private record: RoomRecord | null;
  private alarmAt = 0;
  private reported = 0;
  // why: this lives for a second or two. If the server restarts in between, the longest wait does the same.
  private settled = { ask: "", devices: new Set<string>() };
  private counted: string | null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.phones = new Phones(ctx);
    this.keeper = new BankKeeper(ctx.storage, env);
    const saved = ctx.storage.kv.get<RoomRecord>("record");
    this.record = isReadable(saved) ? saved : null;
    this.counted = ctx.storage.kv.get<string | null>("counted") ?? null;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  async open(code: string, device: string, settings: Settings) {
    if (this.record !== null) return false;
    await this.save(newRecord(code, settings, device, Date.now()), this.moment());
    return true;
  }

  // why: a game that waits with its menu open would go on offering a segment that is gone.
  async hearOwner() {
    if (this.record === null) return;
    await this.keeper.refresh(true);
    await this.change(this.record, this.moment());
  }

  override async fetch(request: Request) {
    // why: an owner who changes something and comes straight to the game sees it in the first view.
    if (this.record !== null) await this.keeper.refresh();
    const { 0: client, 1: server } = new WebSocketPair();
    const response = new Response(null, { status: 101, webSocket: client });
    const device = request.headers.get(DEVICE_HEADER) ?? "";
    if (this.record === null || this.phones.isFull()) {
      server.accept();
      server.close(this.record === null ? CLOSE.noRoom : CLOSE.crowded);
      return response;
    }

    this.phones.accept(server, device, new URL(request.url).searchParams.has("screen"));
    await this.change({ ...this.record, touchedAt: Date.now() }, this.moment());
    return response;
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    if (this.phones.isFlooding(socket)) {
      socket.close(CLOSE.tooFast);
      return;
    }

    const message = parseMessage(raw);
    if (message?.type === "do") await this.move(socket, message);
    if (message?.type === "time") await this.tellTime(socket, message.sentAt);
    if (message?.type === "settled") await this.settle(deviceOn(socket), message.ask);
  }

  override async webSocketClose(socket: WebSocket) {
    await this.hangUp(socket);
  }

  override async webSocketError(socket: WebSocket) {
    await this.hangUp(socket);
  }

  override async alarm() {
    this.alarmAt = 0;
    // why: a game that an older release kept cannot be opened any more, and the names in it go too.
    if (this.record !== null && Date.now() < expiresAt(this.record)) {
      await this.change(this.record, this.moment());
      return;
    }

    this.record = null;
    for (const socket of this.phones.all()) socket.close(CLOSE.noRoom);
    await this.ctx.storage.deleteAll();
  }

  private async move(socket: WebSocket, { id, command }: MoveMessage) {
    if (command === null) {
      send(socket, { type: "ack", id, refusal: "unreadable" });
      return;
    }
    if (DRAWING.has(command.type)) await this.keeper.refresh();
    if (this.record === null) return;

    const moment = this.moment();
    const before = this.record;
    const { record, refusal } = receive(before, { id, device: deviceOn(socket), command }, moment, this.tools());
    if (record !== before) await this.change(record, moment);
    send(socket, { type: "ack", id, refusal });

    const isNewPlayer = command.type === "join" && atTable(record.game).length > atTable(before.game).length;
    if (isNewPlayer) this.inBackground(siteOf(this.env).count("players"));
  }

  // why: what a phone sends arrives in order, so once it says this no earlier tap of its own can follow.
  private async settle(device: string, ask: string) {
    if (this.record === null) return;
    if (this.settled.ask !== ask) this.settled = { ask, devices: new Set() };
    this.settled.devices.add(device);
    const moment = this.moment();
    // why: most of these change nothing, and each save counts against what the host of the site allows in a day.
    if (catchUp(this.record, moment, this.tools()).game !== this.record.game) await this.change(this.record, moment);
  }

  // why: a silent phone leaves no event behind, so each clock check also looks at who is still here.
  private async tellTime(socket: WebSocket, sentAt: number) {
    send(socket, { type: "time", sentAt, now: Date.now() });
    if (this.record === null) return;
    const moment = this.moment();
    const isSame = this.record.here.length === moment.connected.size;
    if (!isSame) await this.change(this.record, moment);
  }

  private async hangUp(socket: WebSocket) {
    this.phones.forget(socket);
    if (this.record !== null) await this.change(this.record, this.moment());
  }

  // why: every change passes here, so the clock, the saved copy and every phone always agree.
  private async change(record: RoomRecord, moment: Moment) {
    const current = catchUp(record, moment, this.tools());
    this.countPlay(this.record ?? record, current);
    await this.save(current, moment);
    const context = contextFor(current, moment, this.tools());
    const speaker = this.phones.speaker(current.game.hosts);
    for (const socket of this.phones.all()) {
      const device = deviceOn(socket);
      const actor = { device, isHost: current.game.hosts.includes(device) };
      this.phones.show(socket, viewFor(current.game, actor, context), socket === speaker);
    }
    this.report(current.code, moment.connected.size);
  }

  private countPlay(before: RoomRecord, after: RoomRecord) {
    const { counted, segment } = tally(this.counted, before.game, after.game);
    if (segment !== null) this.inBackground(siteOf(this.env).count(`play:${segment}`));
    if (counted === this.counted) return;
    this.counted = counted;
    this.ctx.storage.kv.put("counted", counted);
  }

  private async save(record: RoomRecord, moment: Moment) {
    this.record = record;
    this.ctx.storage.kv.put("record", record);
    const wake = wakeAt(record, moment);
    if (wake === this.alarmAt) return;
    this.alarmAt = wake;
    await this.ctx.storage.setAlarm(wake);
  }

  private moment(): Moment {
    return { now: Date.now(), connected: this.phones.devices(), settled: this.settled };
  }

  private tools(): Tools {
    return { bank: this.keeper.bank, random: Math.random, newId: () => randomHex(ID_BYTES) };
  }

  private report(code: string, count: number) {
    if (count === this.reported) return;
    this.reported = count;
    this.inBackground(siteOf(this.env).reportRoom(code, count));
  }

  private inBackground(work: Promise<unknown>) {
    this.ctx.waitUntil(work.catch((error: unknown) => console.error("the site did not hear from a room", error)));
  }
}

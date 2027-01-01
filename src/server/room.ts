import { DurableObject } from "cloudflare:workers";

import { atTable, mayDraw, tally, viewFor, type Command, type Settings } from "#game/index.ts";
import { keyOf } from "#protocol/codes.ts";
import type { InkMessage } from "#protocol/ink.ts";
import { CLOSE, PING, PONG, type ClientMessage } from "#protocol/messages.ts";
import { BankKeeper } from "#server/bank-keeper.ts";
import { BorrowedCode, type Standing } from "#server/borrowed-code.ts";
import { doorWith, isShutOut, playersOf, shutOutFor, withGuest } from "#server/door.ts";
import { answerDoor, visitorFrom } from "#server/doorman.ts";
import { siteOf, type Env } from "#server/env.ts";
import { closedSocket, type Failure } from "#server/http.ts";
import { randomHex } from "#server/identity.ts";
import { Ink } from "#server/ink.ts";
import { deviceOn, parseMessage, Phones, send } from "#server/phones.ts";
import {
  catchUp,
  contextFor,
  expiresAt,
  IDLE_MS,
  isAnyoneIn,
  isReadable,
  newRecord,
  receive,
  wakeAt,
  type Moment,
  type RoomRecord,
  type Tools,
} from "#server/room-record.ts";

// why: a chosen code keeps no game, so it answers with the first code of the game it leads to.
export const LEADS_TO_HEADER = "x-leads-to";
const ID_BYTES = 6;

const DRAWING: ReadonlySet<string> = new Set<Command["type"]>(["segment", "startRound", "draw"]);

type MoveMessage = Extract<ClientMessage, { type: "do" }>;

export class Room extends DurableObject<Env> {
  private readonly phones: Phones;
  private readonly keeper: BankKeeper;
  private readonly borrowed: BorrowedCode;
  private readonly ink: Ink;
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
    this.borrowed = new BorrowedCode(ctx.storage, env);
    this.ink = new Ink(ctx.storage);
    const saved = ctx.storage.kv.get<RoomRecord>("record");
    this.record = isReadable(saved) ? saved : null;
    this.counted = ctx.storage.kv.get<string | null>("counted") ?? null;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  async open(code: string, device: string, settings: Settings) {
    if (this.record !== null || this.borrowed.leadsTo() !== null) return false;
    await this.save(newRecord(code, settings, device, Date.now()), this.moment());
    return true;
  }

  standing(device: string): Standing {
    if (this.record === null) return "gone";
    return this.record.game.hosts.includes(device) ? "yours" : "theirs";
  }

  leadsTo() {
    return this.record === null ? this.borrowed.leadsTo() : this.record.code;
  }

  // why: links with the first code are out already, so that one goes on leading here too.
  async takeCode(chosen: string, device: string, isClosingOld: boolean): Promise<Failure | null> {
    if (this.record === null || this.standing(device) !== "yours") return "notFound";
    if (isAnyoneIn(this.record)) return "someoneJoined";
    const { code } = this.record;
    const lent =
      keyOf(chosen) === code || (await this.env.ROOM.getByName(keyOf(chosen)).lend(code, device, isClosingOld));
    if (lent !== true) return lent;
    const record = this.current();
    if (record === null) return "notFound";
    await this.change({ ...record, shownCode: chosen }, this.moment());
    return null;
  }

  async changeKey(key: string | null, device: string) {
    if (this.record === null || this.standing(device) !== "yours") return false;
    await this.change({ ...this.record, door: doorWith(this.record.game, key) }, this.moment());
    return true;
  }

  async lend(code: string, device: string, isClosingOld: boolean): Promise<Failure | true> {
    const isLent = this.borrowed.leadsTo() === code;
    const standing = this.record === null ? await this.borrowed.standing(device) : this.standing(device);
    if (standing === "theirs") return isLent || "codeTaken";
    if (standing === "yours" && !isLent) {
      if (!isClosingOld) return "codeOfYours";
      await (this.record === null ? this.borrowed.closeGame() : this.closeGame());
    }
    this.borrowed.lead(code);
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
    return true;
  }

  async closeGame() {
    this.record = null;
    this.ink.forget();
    for (const socket of this.phones.all()) socket.close(CLOSE.noRoom);
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  // why: a game that waits with its menu open would go on offering a segment that is gone.
  async hearOwner() {
    if (this.record === null) return;
    await this.keeper.refresh(true);
    await this.change(this.record, this.moment());
  }

  override async fetch(request: Request) {
    const code = this.record === null ? this.borrowed.leadsTo() : null;
    if (code !== null) return new Response(null, { headers: { [LEADS_TO_HEADER]: code } });
    // why: an owner who changes something and comes straight to the game sees it in the first view.
    if (this.record !== null) await this.keeper.refresh();
    const visitor = visitorFrom(request);
    const refusal = await answerDoor(this.env, () => this.record, visitor);
    const record = this.current();
    if (refusal !== null) return closedSocket(refusal);
    if (record === null) return closedSocket(CLOSE.noRoom);
    if (this.phones.isFull()) return closedSocket(CLOSE.crowded);

    const { 0: client, 1: server } = new WebSocketPair();

    this.phones.accept(server, visitor.device, visitor.isScreen);
    const door = withGuest(record.door, visitor.device);
    await this.change({ ...record, door, touchedAt: Date.now() }, this.moment());
    const { stage } = record.game;
    if (stage?.kind === "sketch") this.ink.showTo(server, stage.paper);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    if (this.phones.isFlooding(socket)) {
      socket.close(CLOSE.tooFast);
      return;
    }

    // why: a phone that was shut out may have sent something before it heard so.
    if (this.record !== null && isShutOut(this.record, deviceOn(socket))) return;
    const message = parseMessage(raw);
    if (message?.type === "do") await this.move(socket, message);
    if (message?.type === "time") await this.tellTime(socket, message.sentAt);
    if (message?.type === "voice") await this.giveVoice(socket);
    if (message?.type === "ink") this.hearInk(socket, message);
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

    // why: a chosen code lives as long as the game it leads to.
    if (this.record === null && (await this.borrowed.standing("")) !== "gone") {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
      return;
    }
    await this.closeGame();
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

  private hearInk(socket: WebSocket, message: InkMessage) {
    if (this.record === null) return;
    const device = deviceOn(socket);
    const { game } = this.record;
    const actor = { device, isHost: game.hosts.includes(device) };
    const context = contextFor(this.record, this.moment(), this.tools());
    if (mayDraw(game, actor, message.paper, context)) this.ink.hear(socket, message, this.phones.all());
  }

  private async giveVoice(socket: WebSocket) {
    this.phones.giveVoice(socket);
    if (this.record !== null) await this.change(this.record, this.moment());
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
    this.phones.shutOut(device => shutOutFor(current, device));
    const speaker = this.phones.speaker(current.game.hosts);
    const watchers = this.phones.watchers(playersOf(current.game));
    const { shownCode: code, door } = current;
    for (const socket of this.phones.all()) {
      const device = deviceOn(socket);
      const actor = { device, isHost: current.game.hosts.includes(device) };
      const view = viewFor(current.game, actor, context);
      this.phones.show(socket, { view, code, key: door.key, watchers, isSpeaker: socket === speaker });
    }
    this.report(current.code, moment.connected.size);
  }

  // why: while one room waits for another, its own game may have ended.
  private current() {
    return this.record;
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

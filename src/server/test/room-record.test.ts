import { beforeEach, describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { DEFAULT_SETTINGS, viewFor, type Command } from "#game/index.ts";
import {
  catchUp,
  contextFor,
  expiresAt,
  GRACE_MS,
  HOST_AWAY_MS,
  IDLE_MS,
  newRecord,
  openRecord,
  receive,
  wakeAt,
  type RoomRecord,
  type Tools,
} from "#server/room-record.ts";

const START = 1_800_000_000_000;

const setRoom = () => {
  const ids = { last: 0 };
  const tools: Tools = {
    bank: bundledBank,
    random: () => 0.4,
    newId: () => {
      ids.last += 1;
      return `id${ids.last}`;
    },
  };
  const connected = new Set<string>();
  const room = {
    record: newRecord("ABCDE", { ...DEFAULT_SETTINGS, quizCount: 2 }, "host", START),
    now: START,
    connected,
    moment: () => ({
      now: room.now,
      connected: new Set(connected),
      settled: { ask: "", devices: new Set<string>() },
      compared: [],
    }),
    sync: () => {
      room.record = catchUp(room.record, room.moment(), tools);
    },
    connect: (...devices: string[]) => {
      for (const device of devices) connected.add(device);
      room.sync();
    },
    drop: (device: string) => {
      connected.delete(device);
      room.sync();
    },
    wait: (ms: number) => {
      room.now += ms;
      room.sync();
    },
    send: (device: string, id: string, command: Command) => {
      const { record, refusal } = receive(room.record, { id, device, command }, room.moment(), tools);
      room.record = record;
      return refusal;
    },
    view: (device: string) =>
      viewFor(room.record.game, { device, isHost: device === "host" }, contextFor(room.record, room.moment(), tools)),
    wake: () => wakeAt(room.record, room.moment()),
  };
  return room;
};

describe("a room", () => {
  const box = { room: setRoom() };
  beforeEach(() => {
    box.room = setRoom();
    box.room.connect("host", "a", "b", "c");
    for (const name of ["a", "b", "c"]) box.room.send(name, "join", { type: "join", name, isReturning: false });
  });

  it("opens what this release or the one before it saved, and nothing older", () => {
    const { record } = setRoom();
    const { door, ...before } = record;
    expect(openRecord(record)).toBe(record);
    expect(openRecord({ ...before, version: 22 })).toMatchObject({ version: record.version, code: "ABCDE", door });
    expect(openRecord(undefined)).toBeNull();
  });

  it("counts a repeated move once", () => {
    const { room } = box;
    const person = room.record.game.people[0]?.id ?? "";
    expect(room.send("host", "m1", { type: "award", person })).toBeNull();
    expect(room.send("host", "m1", { type: "award", person })).toBeNull();
    expect(room.record.game.people[0]?.points).toBe(10);
    room.send("host", "m2", { type: "award", person });
    expect(room.record.game.people[0]?.points).toBe(20);
  });

  it("lets two phones use the same move name", () => {
    const { room } = box;
    room.send("host", "x", { type: "segment", segment: "quiz" });
    room.send("host", "y", { type: "startRound" });
    room.wait(4000);
    const ask = room.record.game.stage?.kind === "round" ? room.record.game.stage.ask.id : "";
    expect(room.send("a", "same", { type: "answer", ask, option: 0, at: room.now })).toBeNull();
    expect(room.send("b", "same", { type: "answer", ask, option: 1, at: room.now })).toBeNull();
    expect(room.view("a").stage).toMatchObject({ ask: { done: ["id1", "id2"] } });
  });

  it("keeps a phone's place for a short while after it drops", () => {
    const { room } = box;
    room.drop("a");
    expect(room.view("host").people[0]?.isHere).toBe(true);
    expect(room.wake()).toBe(START + GRACE_MS);
    room.wait(GRACE_MS);
    expect(room.view("host").people[0]?.isHere).toBe(false);
    room.connect("a");
    expect(room.view("host").people[0]?.isHere).toBe(true);
  });

  it("lets someone who reopens the game in another browser have their seat back at once", () => {
    const { room } = box;
    const name = room.view("a").people[0]?.name ?? "";
    room.connect("other-browser");
    expect(room.send("other-browser", "j1", { type: "join", name, isReturning: true })).toBe("nameTaken");
    room.drop("a");
    expect(room.send("other-browser", "j2", { type: "join", name, isReturning: false })).toBe("nameAway");
    expect(room.send("other-browser", "j3", { type: "join", name, isReturning: true })).toBeNull();
    expect(room.view("other-browser").me).toBe("id1");
  });

  it("holds everyone's place when the server itself restarts", () => {
    const { room } = box;
    room.send("host", "s", { type: "segment", segment: "quiz" });
    room.send("host", "r", { type: "startRound" });
    room.wait(3000);
    const ask = room.record.game.stage?.kind === "round" ? room.record.game.stage.ask.id : "";
    room.send("a", "t", { type: "answer", ask, option: 0, at: room.now });
    room.connected.clear();
    room.connect("a");
    expect(room.view("a").stage).toMatchObject({ ask: { isClosing: false, isRevealed: false } });
    expect(room.view("a").isHostAway).toBe(false);
  });

  it("offers the game to the players once the host has been away a minute", () => {
    const { room } = box;
    room.drop("host");
    expect(room.send("a", "t1", { type: "takeOver" })).toBe("hostIsHere");
    room.wait(HOST_AWAY_MS - 1);
    expect(room.view("a").isHostAway).toBe(false);
    expect(room.wake()).toBe(START + HOST_AWAY_MS);
    room.wait(1);
    expect(room.view("a").isHostAway).toBe(true);
    expect(room.send("a", "t2", { type: "takeOver" })).toBeNull();
    expect(room.record.game.hosts).toEqual(["a", "host"]);
    room.connect("host");
    expect(room.view("host").isHostAway).toBe(false);
  });

  it("keeps running a question while the host is away", () => {
    const { room } = box;
    room.send("host", "s", { type: "segment", segment: "quiz" });
    room.send("host", "r", { type: "startRound" });
    room.drop("host");
    const seen = new Set<number>();
    while (room.wake() < expiresAt(room.record)) {
      room.now = room.wake();
      room.sync();
      const { stage } = room.record.game;
      if (stage?.kind === "round") seen.add(stage.no);
    }
    expect([...seen]).toEqual([1, 2]);
    expect(room.record.game.stage).toMatchObject({ isOver: true });
  });

  it("goes to sleep until it expires when nothing is happening", () => {
    const { room } = box;
    expect(room.wake()).toBe(START + IDLE_MS);
    room.send("host", "s", { type: "segment", segment: "quiz" });
    room.wait(1000);
    room.send("host", "s2", { type: "undo" });
    expect(room.wake()).toBeGreaterThanOrEqual(START + IDLE_MS);
  });

  it("does not grow without end", () => {
    const { room } = box;
    const person = room.record.game.people[0]?.id ?? "";
    for (let move = 0; move < 900; move += 1) room.send("host", `m${move}`, { type: "award", person });
    const size = (record: RoomRecord) => JSON.stringify(record).length;
    expect(size(room.record)).toBeLessThan(60_000);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { counted, POINTS, scoreText } from "#web/copy/arabic.ts";
import { Outbox } from "#web/table/outbox.ts";
import { ServerClock, steadyNow } from "#web/table/server-clock.ts";

const SERVER_AHEAD_MS = 7000;

describe("the clock every phone counts from", () => {
  beforeEach(() => vi.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => vi.useRealTimers());

  const ask = (clock: ServerClock, there: number, back: number) => {
    const sentAt = steadyNow();
    vi.advanceTimersByTime(there);
    const serverNow = Date.now() + SERVER_AHEAD_MS;
    vi.advanceTimersByTime(back);
    clock.hear(sentAt, serverNow);
  };

  it("trusts the fastest answer, not the latest", () => {
    const clock = new ServerClock();
    ask(clock, 900, 100);
    ask(clock, 20, 20);
    ask(clock, 60, 1200);
    expect(clock.now() - Date.now()).toBe(SERVER_AHEAD_MS);
  });

  it("keeps the time when the device sets its own clock again, and says that it was set", () => {
    const clock = new ServerClock();
    ask(clock, 10, 10);
    const before = clock.now();
    expect(clock.hasJumped).toBe(false);
    vi.setSystemTime(Date.now() - 45_000);
    expect(clock.now()).toBe(before);
    expect(clock.hasJumped).toBe(true);
    clock.reset();
    expect(clock.hasJumped).toBe(false);
  });

  it("drops what it heard before its own pace stopped for a while", () => {
    const clock = new ServerClock();
    ask(clock, 5, 5);
    const truth = clock.now() + 45_000;
    clock.hear(steadyNow() - 400, truth - 200);
    expect(Math.abs(clock.now() - truth)).toBeLessThanOrEqual(200);
  });

  it("starts over after a new connection", () => {
    const clock = new ServerClock();
    ask(clock, 10, 10);
    clock.reset();
    expect(clock.isSet).toBe(false);
  });
});

describe("moves on their way to the server", () => {
  it("waits with a move until it is answered, and sends it again under the same name", async () => {
    const outbox = new Outbox();
    const { id, answer } = outbox.add({ type: "undo" });
    expect(outbox.waiting().map(move => move.id)).toEqual([id]);
    outbox.settle(id, "late");
    outbox.settle(id, null);
    expect(outbox.waiting()).toEqual([]);
    await expect(answer).resolves.toBe("late");
  });
});

describe("counting in Arabic", () => {
  it("follows the number", () => {
    expect([1, 2, 3, 10, 11, 100, 103].map(count => counted(count, POINTS))).toEqual([
      "نقطة",
      "نقطتين",
      "٣ نقاط",
      "١٠ نقاط",
      "١١ نقطة",
      "١٠٠ نقطة",
      "١٠٣ نقاط",
    ]);
    expect([0, 10, 7.5].map(scoreText)).toEqual(["صفر", "١٠", "٧٫٥"]);
  });
});

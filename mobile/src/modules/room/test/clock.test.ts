import { afterEach, beforeEach, expect, setSystemTime, test } from "bun:test";

import { createClock } from "@/modules/room/clock";

const NOW = 1_000_000;

beforeEach(() => {
  setSystemTime(NOW);
});

afterEach(() => {
  setSystemTime();
});

test("a slow reply does not move a clock that a quick reply set", () => {
  const clock = createClock();
  clock.sync({ offset: 5000, roundTrip: 80 });
  clock.sync({ offset: 6400, roundTrip: 3000 });
  expect(clock.now()).toBe(NOW + 5000);
});

test("a quicker reply corrects a slower one", () => {
  const clock = createClock();
  clock.sync({ offset: 6400, roundTrip: 3000 });
  clock.sync({ offset: 5000, roundTrip: 80 });
  expect(clock.now()).toBe(NOW + 5000);
});

test("changing the phone's own time is noticed, however slow the reply", () => {
  const clock = createClock();
  clock.sync({ offset: 5000, roundTrip: 80 });
  clock.sync({ offset: 3_600_000, roundTrip: 3000 });
  expect(clock.now()).toBe(NOW + 3_600_000);
});

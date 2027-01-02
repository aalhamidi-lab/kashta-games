import { expect, it } from "vitest";

import { takeShare } from "#server/daily-share.ts";

const DAY_MS = 86_400_000;
const MIDNIGHT = Date.parse("2027-01-02T00:00:00Z");

it("stops asking long before the free share of the day is used up, and starts again at midnight UTC", () => {
  const kept = new Map<string, unknown>();
  const kv = { get: (key: string) => kept.get(key), put: (key: string, value: unknown) => kept.set(key, value) };
  const storage = { kv } as unknown as DurableObjectStorage;
  const askAllDay = (day: number) =>
    Array.from({ length: 2000 }, (_, at) => takeShare(storage, day + at * 40_000)).filter(Boolean).length;
  expect(askAllDay(MIDNIGHT)).toBe(200);
  expect(takeShare(storage, MIDNIGHT + DAY_MS - 1)).toBe(false);
  expect(askAllDay(MIDNIGHT + DAY_MS)).toBe(200);
});

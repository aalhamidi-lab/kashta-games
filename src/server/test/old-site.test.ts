import { describe, expect, it } from "vitest";

import { fromDatabase } from "#server/old-site.ts";

const databaseWith = (rows: Record<string, { v: unknown; n: number }>) => {
  const statement = (key: string) => ({ first: () => Promise.resolve(rows[key] ?? null) });
  return { prepare: () => ({ bind: statement }) } as unknown as D1Database;
};

describe("the old site's database", () => {
  it("gives its content and pictures", async () => {
    const old = fromDatabase(
      databaseWith({ content: { v: '{"title":"ملح"}', n: 0 }, "img/one": { v: [255, 216, 7], n: 0 } })
    );
    await expect(old.content()).resolves.toEqual({ title: "ملح" });
    const picture = await old.image("one");
    expect([...new Uint8Array(picture?.bytes ?? new ArrayBuffer(0))]).toEqual([255, 216, 7]);
  });

  it("says so when nothing was ever changed, and passes over a picture kept in pieces", async () => {
    const old = fromDatabase(databaseWith({ "img/huge": { v: [1], n: 2 } }));
    await expect(old.content()).resolves.toBeNull();
    await expect(old.image("huge")).resolves.toBeNull();
    await expect(old.image("lost")).resolves.toBeNull();
  });
});

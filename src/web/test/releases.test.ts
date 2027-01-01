import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLAYABLE, type Segment } from "#game/index.ts";
import { isNewSegment, RELEASES, releasesWithout, VERSION } from "#web/copy/releases.ts";

const drawer = new Map<string, string>();

// what: opens the page anew on a phone that already keeps these things.
const visit = async (kept: Record<string, unknown> = {}) => {
  drawer.clear();
  for (const [name, value] of Object.entries(kept)) drawer.set(`milh:${name}`, JSON.stringify(value));
  vi.resetModules();
  const news = await import("#web/news/seen-news.ts");
  news.welcomeNewcomer();
  return news;
};

beforeEach(() => {
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => drawer.get(name) ?? null,
    setItem: (name: string, value: string) => drawer.set(name, value),
  });
});

describe("what is new", () => {
  it("says something about every release, and the newest gives the page its number", () => {
    expect(VERSION).toBe(`الإصدار ${RELEASES[0]?.no}`);
    expect(new Set(RELEASES.map(({ no }) => no)).size).toBe(RELEASES.length);
    for (const { news } of RELEASES) expect(news.length).toBeGreaterThan(0);
  });

  it("gives every release that went out its day, and only the newest may still wait for one", () => {
    const days = RELEASES.slice(1).map(({ day }) => day ?? "none");
    for (const day of days) expect(day).toMatch(/^\d{4}-\d\d-\d\d$/);
    const newest = RELEASES[0]?.day ?? "9999";
    expect([newest, ...days]).toEqual([newest, ...days].sort((a, b) => b.localeCompare(a)));
  });

  const missedBy = (news: Awaited<ReturnType<typeof visit>>, removed: readonly Segment[] = []) =>
    news.missedReleases(news.seenNews.get(), removed).map(({ no }) => no);

  it("tells whoever played before, once", async () => {
    const news = await visit({ "my-name": "سعد" });
    expect(missedBy(news)).toEqual(["٢٫٠٧", "٢٫٠٦", "٢٫٠٥", "٢٫٠٤", "٢٫٠٣"]);
    news.markNewsSeen();
    expect(missedBy(news)).toEqual([]);
  });

  it("tells whoever only hosted before", async () => {
    expect(missedBy(await visit({ "recent-games": [] }))).not.toEqual([]);
  });

  it("leaves a newcomer alone until the next release", async () => {
    expect(missedBy(await visit())).toEqual([]);
    expect(missedBy(await visit({ "seen-news": "٢٫٠٦" }))).toEqual(["٢٫٠٧"]);
  });

  it("tells a phone that knows a number which is gone about the newest release alone", async () => {
    expect(missedBy(await visit({ "seen-news": "٩٫٩٩" }))).toEqual(["٢٫٠٧"]);
  });

  it("names what came since the last visit and nothing older, with the segments first", async () => {
    const { headline, missedReleases } = await visit();
    expect(headline(missedReleases("٢٫٠٣", []))).toBe("«ارسمها!»، و«قرّبت!»، وغيرها");
    const played: Segment[] = ["sketch", "dial", "titles", "outsider", "taboo", "bomb", "bluff", "funny", "tale"];
    expect(headline(missedReleases("٢٫٠٣", played))).toContain("«مشّها عليهم!» ما تكشفكم");
    expect(headline(missedReleases(null, ["sketch"]))).not.toContain("ارسمها");
  });

  it("keeps quiet about a segment that was taken away", () => {
    const shown = releasesWithout(PLAYABLE).flatMap(({ news }) => news);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.some(item => "segment" in item)).toBe(false);
  });

  it("marks the segments of the last releases in the menu, and no old one", () => {
    expect(["sketch", "dial", "quiz", "idle"].map(name => isNewSegment(name as Segment))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

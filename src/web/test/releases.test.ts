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

  it("tells whoever played before, once", async () => {
    const news = await visit({ "my-name": "سعد" });
    expect(news.isFresh(news.seenNews.get())).toBe(true);
    news.markNewsSeen();
    expect(news.isFresh(news.seenNews.get())).toBe(false);
  });

  it("tells whoever only hosted before", async () => {
    const news = await visit({ "recent-games": [] });
    expect(news.isFresh(news.seenNews.get())).toBe(true);
  });

  it("leaves a newcomer alone until the next release", async () => {
    const news = await visit();
    expect(news.isFresh(news.seenNews.get())).toBe(false);
    const older = await visit({ "seen-news": "٢٫٠٣" });
    expect(older.isFresh(older.seenNews.get())).toBe(true);
  });

  it("names what came since the last visit and nothing older, with the segments first", async () => {
    const { headline } = await visit();
    expect(headline("٢٫٠٣", [])).toBe("«برا السالفة»، و«قول بس لا تقول»، وغيرها");
    const played: Segment[] = ["outsider", "taboo", "bomb", "bluff", "funny", "tale"];
    expect(headline("٢٫٠٣", played)).not.toContain("اللعبة بين تطبيقاتك");
    expect(headline("٢٫٠٣", played)).toContain("خلطة اللمّة");
    expect(headline(null, ["outsider"])).not.toContain("برا السالفة");
  });

  it("keeps quiet about a segment that was taken away", () => {
    const shown = releasesWithout(PLAYABLE).flatMap(({ news }) => news);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.some(item => "segment" in item)).toBe(false);
  });

  it("marks the segments of the last releases in the menu, and no old one", () => {
    expect(["outsider", "taboo", "quiz", "idle"].map(name => isNewSegment(name as Segment))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});

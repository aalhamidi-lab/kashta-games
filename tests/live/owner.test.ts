import { describe, expect, it } from "vitest";

import type { Bank } from "#content/schema.ts";
import type { Overview } from "#protocol/owner.ts";
import type { Review } from "#protocol/review.ts";

import { newPhone, setLiveTable } from "./phone.ts";
import type { Phone } from "./pretend-phone.ts";
import { OWNER_PIN } from "./server.ts";

const REVIEW: Review = {
  id: "mine1",
  evening: "evening1",
  release: "٢٫٠٤",
  score: 7,
  best: "quiz",
  least: "balloons",
  played: ["quiz", "balloons"],
  isHost: true,
  trouble: "points",
  remark: "",
};

const signIn = async () => {
  const visitor = await newPhone();
  const response = await visitor.call("POST", "owner/session", { pin: OWNER_PIN });
  expect(response.status).toBe(200);
  return visitor;
};

const overview = async (owner: Phone) => (await (await owner.call("GET", "owner/")).json()) as Overview;

const KIND = { type: "segment", segment: "kind" } as const;

const topic = (id: string, text: string) => ({ deck: "topics", item: { id, text } });

describe("the owner's page", () => {
  it("opens only with the right PIN", async () => {
    const visitor = await newPhone();
    expect((await visitor.call("GET", "owner/")).status).toBe(401);
    expect((await visitor.call("POST", "owner/session", { pin: "nope" })).status).toBe(403);
    expect((await visitor.call("GET", "owner/")).status).toBe(401);
    visitor.cookie = "owner=9999999999999.00";
    expect((await visitor.call("GET", "owner/")).status).toBe(401);
    expect((await (await signIn()).call("GET", "owner/")).status).toBe(200);
  });

  it("changes what everyone plays with, and remembers what was removed", async () => {
    const owner = await signIn();
    const before = await overview(owner);
    const [first] = before.bank.topics;
    await owner.call("POST", "owner/items", { edits: [topic("t-mine1", "موضوع جديد من المدير")] });
    await owner.call("DELETE", "owner/items", { deck: "topics", ids: [first?.id] });
    const { bank } = (await (await fetch(`${owner.address}/api/bank`)).json()) as { bank: Bank };
    expect(bank.topics.map(({ id }) => id)).toContain("t-mine1");
    expect(bank.topics.map(({ id }) => id)).not.toContain(first?.id);
  });

  it("takes a segment out of every game, and brings it back", async () => {
    const owner = await signIn();
    const bringBack = async () => (await owner.call("DELETE", "owner/removed", { segment: "kind" })).status;
    const remove = async () => (await owner.call("POST", "owner/removed", { segment: "kind" })).status;
    const pick = async () => {
      const { host } = await setLiveTable("أ");
      return { isListed: host.view?.removed.includes("kind"), refusal: await host.send(KIND) };
    };
    expect(await pick()).toEqual({ isListed: false, refusal: null });
    expect(await remove()).toBe(200);
    expect((await overview(owner)).bank.removed).toContain("kind");
    expect(await pick()).toEqual({ isListed: true, refusal: "segmentRemoved" });
    expect(await bringBack()).toBe(200);
    const visitor = await newPhone();
    const home = await (await visitor.call("POST", "visit", { isPlaying: false })).json();
    expect(home).toMatchObject({ removed: [] });
    expect((await owner.call("POST", "owner/removed", { segment: "idle" })).status).toBe(400);
  });

  it("tells a game that is only waiting which segments it has now", async () => {
    const owner = await signIn();
    const { host } = await setLiveTable("أ");
    const isRemoved = () => host.view?.removed.includes("wisdom");
    expect(isRemoved()).toBe(false);
    await owner.call("POST", "owner/removed", { segment: "wisdom" });
    await host.until(() => isRemoved() === true);
    await owner.call("DELETE", "owner/removed", { segment: "wisdom" });
    await host.until(() => isRemoved() === false);
  });

  it("refuses a question with a repeated option", async () => {
    const owner = await signIn();
    const item = { id: "q-dup1", category: "تاريخ", text: "؟", answer: "أ", reference: "", level: null };
    const edits = [{ deck: "questions", item: { ...item, wrong: ["أ", "ب", "ج", "د", "هـ"] } }];
    expect((await owner.call("POST", "owner/items", { edits })).status).toBe(400);
  });

  it("keeps pictures and serves them", async () => {
    const owner = await signIn();
    const sent = await fetch(`${owner.address}/api/owner/images`, {
      method: "POST",
      headers: { cookie: owner.cookie, "content-type": "image/png" },
      body: new Uint8Array([137, 80, 78, 71]),
    });
    const { bank } = (await sent.json()) as Overview;
    const id = bank.images.at(-1) ?? "";
    const picture = await fetch(`${owner.address}/api/images/${id}`);
    expect(picture.headers.get("content-type")).toBe("image/png");
    expect((await picture.arrayBuffer()).byteLength).toBe(4);
    await owner.call("DELETE", `owner/images/${id}`);
    expect((await fetch(`${owner.address}/api/images/${id}`)).status).toBe(404);
  });

  it("brings the old site's content over once, however often it is asked", async () => {
    const owner = await signIn();
    const first = await owner.call("POST", "owner/import");
    expect(await first.json()).toMatchObject({ isFound: true, items: 2, skipped: [], images: 1, imagesLeft: 2 });
    const again = await owner.call("POST", "owner/import");
    expect(await again.json()).toMatchObject({ images: 0 });
    const { bank, settings } = await overview(owner);
    expect(bank.questions.filter(({ text }) => text === "سؤال أضافه المدير؟")).toHaveLength(1);
    expect(bank.images).toContain("i-old-pic1");
    expect(settings).toMatchObject({ seats: 14, tagline: "سطر من الموقع القديم" });
  });

  it("counts visitors, games and players for the day", async () => {
    const owner = await signIn();
    const today = async () => (await overview(owner)).stats.days[0] ?? { visitors: 0, games: 0, players: 0 };
    const before = await today();
    const visitor = await newPhone();
    await visitor.visit();
    const code = await visitor.openRoom();
    await visitor.connect(code);
    await visitor.send({ type: "join", name: "زائر", isReturning: false });
    const after = await today();
    expect(after.visitors).toBeGreaterThanOrEqual(before.visitors + 1);
    expect(after.games).toBeGreaterThanOrEqual(before.games + 1);
    expect(after.players).toBeGreaterThanOrEqual(before.players + 1);
  });

  it("ends every page with the owner's own line, and with none until they write one", async () => {
    const owner = await signIn();
    const visitor = await newPhone();
    const line = async () => {
      const home: unknown = await (await visitor.call("POST", "visit", { isPlaying: false })).json();
      return home;
    };
    const write = async (credit: string) => (await owner.call("PUT", "owner/credit", { credit })).status;
    expect(await line()).toMatchObject({ credit: "" });
    expect((await visitor.call("PUT", "owner/credit", { credit: "أنا" })).status).toBe(401);
    expect(await write("  تطوير فلان ")).toBe(200);
    expect(await line()).toMatchObject({ credit: "تطوير فلان" });
    expect((await overview(owner)).credit).toBe("تطوير فلان");
    expect(await write("ا".repeat(61))).toBe(400);
    expect(await write("")).toBe(200);
    expect(await line()).toMatchObject({ credit: "" });
  });

  it("counts how often each segment is played, with the most played first", async () => {
    const owner = await signIn();
    const plays = async () => (await overview(owner)).stats.plays;
    const wordsIn = (all: Overview["stats"]["plays"]) => all.find(({ segment }) => segment === "word")?.count ?? 0;
    const before = wordsIn(await plays());
    const { host } = await setLiveTable("أ", "ب");
    const askOn = () => (host.view?.stage?.kind === "round" ? host.view.stage.ask : null);
    await host.send({ type: "segment", segment: "word" });
    await host.send({ type: "startRound" });
    await host.until(() => askOn() !== null);
    expect(wordsIn(await plays())).toBe(before);
    // why: a question opens after the count to three, and nobody can end it before that.
    const show = async () => host.send({ type: "reveal", ask: askOn()?.id ?? "" });
    await expect.poll(show, { timeout: 6000, interval: 300 }).toBeNull();
    await host.until(() => askOn()?.isRevealed === true);
    await expect.poll(async () => wordsIn(await plays())).toBe(before + 1);
    const counts = (await plays()).map(({ count }) => count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });

  it("hears what people say about the game, once for each phone, with its last answer", async () => {
    const owner = await signIn();
    const reviews = async () => (await overview(owner)).reviews;
    await owner.call("DELETE", "owner/reviews", { id: null });
    const [first, second] = [await newPhone(), await newPhone()];
    const give = async (phone: Phone, change: Partial<Review>) =>
      phone.call("POST", "reviews", { ...REVIEW, ...change });
    await give(first, {});
    await give(first, { score: 9, remark: "  زيدوا الأسئلة  " });
    await give(second, { id: "mine2", evening: "evening2", score: 10, isHost: false, trouble: null });
    await give(second, { id: "mine3", evening: "evening3", score: 2, release: "٢٫٠٣", trouble: null });
    const { all, releases } = await reviews();
    const [newest, older] = releases;
    expect([newest?.release, older?.release, older?.summary.average]).toEqual(["٢٫٠٤", "٢٫٠٣", 2]);
    expect(newest?.summary.average).toBe(9.5);
    const { average, remarks, troubles, mostLiked, leastLiked } = all;
    expect({ mostLiked, leastLiked }).toEqual({ mostLiked: ["quiz"], leastLiked: ["balloons"] });
    expect(remarks).toMatchObject([{ id: "mine1", score: 9, isHost: true, text: "زيدوا الأسئلة" }]);
    expect(troubles).toContainEqual({ trouble: "points", count: 1 });
    expect(average).toBe(7);

    expect((await first.call("DELETE", "owner/reviews", { id: null })).status).toBe(401);
    await owner.call("DELETE", "owner/reviews", { id: "mine1" });
    expect((await reviews()).all.remarks).toEqual([]);
  });

  it("does not listen to another website", async () => {
    const owner = await signIn();
    const response = await fetch(`${owner.address}/api/owner/`, {
      headers: { cookie: owner.cookie, origin: "https://example.com" },
    });
    expect(response.status).toBe(400);
  });
});

describe("the lock on the owner's page", () => {
  it("closes after eight wrong tries from one address, even for the right PIN", async () => {
    const guesser = await newPhone();
    const statuses: number[] = [];
    for (let tries = 0; tries < 10; tries += 1) {
      // oxlint-disable-next-line eslint/no-await-in-loop
      statuses.push((await guesser.call("POST", "owner/session", { pin: `guess-${tries}` })).status);
    }
    expect(statuses.at(-1)).toBe(429);
    expect((await guesser.call("POST", "owner/session", { pin: OWNER_PIN })).status).toBe(429);
  });
});

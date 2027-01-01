import { describe, expect, it } from "vitest";

import { CLOSE } from "#protocol/messages.ts";

import { newPhone, setLiveTable } from "./phone.ts";
import type { Phone } from "./pretend-phone.ts";

const KEY = "4821";
// why: the line ends at once for the game, and this runtime takes up to ten seconds to let go of it.
const LETTING_GO_MS = 15_000;
const SLOW_TEST_MS = 40_000;

const lockedTable = async (...names: string[]) => {
  const table = await setLiveTable(...names);
  expect(await table.host.changeKey(table.code, KEY)).toBe(true);
  await table.host.until(() => table.host.key === KEY);
  return table;
};

const tryOneByOne = async (
  phone: Phone,
  [next, ...rest]: { code: string; key?: string }[]
): Promise<(number | null)[]> => {
  if (next === undefined) return [];
  const { closed } = await phone.connect(next.code, { key: next.key ?? "" });
  return [closed, ...(await tryOneByOne(phone, rest))];
};

const wrongCodes = (count: number) => Array.from({ length: count }, (_, place) => ({ code: `NOPE${place}` }));

describe("a number on the door of a game", () => {
  it("shows nothing to whoever comes with the code alone, and lets in whoever has the number", async () => {
    const { code, host } = await lockedTable("أ");
    const guest = await newPhone();
    expect((await guest.connect(code)).closed).toBe(CLOSE.locked);
    expect(guest.view).toBeNull();
    expect((await guest.connect(code, { key: "0000" })).closed).toBe(CLOSE.wrongKey);
    expect(guest.view).toBeNull();
    expect((await guest.connect(code, { key: KEY })).closed).toBeNull();
    await guest.send({ type: "join", name: "ب", isReturning: false });
    await host.until(() => host.view?.people.length === 2);
    guest.drop();
    expect((await guest.connect(code)).closed).toBeNull();
  });

  it(
    "sends out those who only watched, and keeps everyone with a name",
    async () => {
      const { code, host, players } = await setLiveTable("أ");
      const [player = host] = players;
      const watcher = await (await newPhone()).connect(code);
      const screen = await (await newPhone()).connect(code, { isScreen: true });
      await host.until(() => host.watchers.phones === 1 && host.watchers.screens === 1);
      expect(await host.changeKey(code, KEY)).toBe(true);
      await watcher.until(() => watcher.closed !== null, LETTING_GO_MS);
      await screen.until(() => screen.closed !== null, LETTING_GO_MS);
      expect([watcher.closed, screen.closed]).toEqual([CLOSE.locked, CLOSE.locked]);
      await player.until(() => player.key === KEY && player.watchers.phones + player.watchers.screens === 0);
      expect(player.closed).toBeNull();
      const views = watcher.views;
      await host.send({ type: "startRound" });
      expect(watcher.views).toBe(views);
    },
    SLOW_TEST_MS
  );

  it(
    "stays shut for somebody the host sent out, even with the number",
    async () => {
      const { code, host, players } = await lockedTable("أ");
      const [player = host] = players;
      await host.send({ type: "unseat", person: player.view?.me ?? "" });
      await player.until(() => player.closed !== null, LETTING_GO_MS);
      expect(player.closed).toBe(CLOSE.sentOut);
      expect((await player.connect(code, { key: KEY })).closed).toBe(CLOSE.sentOut);
    },
    SLOW_TEST_MS
  );

  it("is for the host alone, has four digits, and comes off again", async () => {
    const { code, host, players } = await lockedTable("أ");
    expect(await players[0]?.changeKey(code, null)).toBe(false);
    expect(await host.changeKey(code, "12")).toBe(false);
    expect(await host.changeKey(code, "12345")).toBe(false);
    expect(await host.changeKey("ZZZZZ", KEY)).toBe(false);
    expect(await host.changeKey(code, null)).toBe(true);
    expect((await (await newPhone()).connect(code)).closed).toBeNull();
  });
});

describe("guessing", () => {
  it("warns one wrong code before the door shuts, and then opens no game at all", async () => {
    const { code, host } = await setLiveTable("أ");
    const guesser = await newPhone();
    expect(await tryOneByOne(guesser, wrongCodes(6))).toEqual([
      CLOSE.noRoom,
      CLOSE.noRoom,
      CLOSE.noRoom,
      CLOSE.lastRoom,
      CLOSE.tooMany,
      CLOSE.tooMany,
    ]);
    expect((await guesser.connect(code)).closed).toBe(CLOSE.tooMany);
    expect((await (await newPhone()).connect(code)).closed).toBeNull();
    expect(host.closed).toBeNull();
  });

  it("counts wrong numbers the same way, and never the right ones", async () => {
    const { code } = await lockedTable("أ");
    const guest = await newPhone();
    const wrong = { code, key: "1111" };
    expect(await tryOneByOne(guest, [wrong, wrong, { code }, wrong, wrong])).toEqual([
      CLOSE.wrongKey,
      CLOSE.wrongKey,
      CLOSE.locked,
      CLOSE.wrongKey,
      CLOSE.lastKey,
    ]);
    expect((await guest.connect(code, { key: KEY })).closed).toBeNull();
    const other = await setLiveTable("ب");
    expect((await guest.connect(other.code)).closed).toBeNull();
    expect((await guest.connect("NOPE9")).closed).toBe(CLOSE.tooMany);
    guest.drop();
    expect((await guest.connect(code)).closed).toBeNull();
  });

  it("is counted one by one, however many are sent at the same moment", async () => {
    const { code } = await lockedTable("أ");
    const guesser = await newPhone();
    const copies = await Promise.all(
      Array.from({ length: 12 }, async (_, place) => {
        const copy = await newPhone();
        copy.cookie = guesser.cookie;
        return (await copy.connect(code, { key: place === 11 ? KEY : `900${place % 10}` })).closed;
      })
    );
    expect(copies.filter(reason => reason === CLOSE.wrongKey || reason === CLOSE.lastKey).length).toBeLessThan(5);
  });
});

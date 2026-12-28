import { describe, expect, it } from "vitest";

import { CLOSE } from "#protocol/messages.ts";

import { newPhone, setLiveTable } from "./phone.ts";

const join = { type: "join", name: "سالم", isReturning: false } as const;

const setOwnCode = async (own: string) => {
  const host = await newPhone();
  const first = await host.openRoom();
  await host.connect(first);
  expect(await host.changeCode(first, own)).toBeNull();
  await host.until(() => host.code === own.toUpperCase());
  return { host, first };
};

describe("a code that the host chose", () => {
  it("leads to the same game as the first one, however it is written", async () => {
    const { host, first } = await setOwnCode("oilo1");
    const phones = await Promise.all([first, "OILO1"].map(async code => (await newPhone()).connect(code)));
    expect(phones.map(({ code }) => code)).toEqual(["OILO1", "OILO1"]);
    const typed = await (await newPhone()).connect("01L0I");
    await typed.send(join);
    await host.until(() => host.view?.people.length === 1);
    const screen = await (await newPhone()).connect("OILO1", { isScreen: true });
    expect(screen.view?.people.map(({ name }) => name)).toEqual(["سالم"]);
  });

  it("can be changed again, until a player has joined", async () => {
    const { host, first } = await setOwnCode("SAHRA");
    expect(await host.changeCode("SAHRA", "sahra٢")).toBeNull();
    await host.until(() => host.code === "SAHRA2");
    expect(await host.changeCode("SAHRA2", first)).toBeNull();
    await host.until(() => host.code === first);
    await host.send({ type: "join", name: "بدر", isReturning: false });
    expect(await host.changeCode(first, "SAHRA3")).toBeNull();

    const player = await (await newPhone()).connect("SAHRA");
    expect(player.view?.people).toMatchObject([{ name: "بدر", isHost: true }]);
    await player.send(join);
    expect(await host.changeCode("SAHRA3", "SAHRA4")).toBe("someoneJoined");
  });

  it("is refused when another game has it, and nothing changes", async () => {
    await setOwnCode("AHLY1");
    const { host, code, players } = await setLiveTable();
    expect(players).toEqual([]);
    expect(await host.changeCode(code, "ahlyi")).toBe("codeTaken");
    const other = await newPhone();
    expect(await host.changeCode(code, await other.openRoom())).toBe("codeTaken");
    expect(host.code).toBe(code);
    expect((await (await newPhone()).connect(code)).closed).toBeNull();
  });

  it("is for the host alone, and has to be one that can be typed", async () => {
    const { host, code } = await setLiveTable();
    expect(await (await newPhone()).changeCode(code, "HILAL")).toBe("notFound");
    expect(await host.changeCode("ZZZZZ", "HILAL")).toBe("notFound");
    const bad = ["ABC", "NINELONG9", "أهلي", "A-B-C", ""];
    const answers = await Promise.all(bad.map(own => host.changeCode(code, own)));
    expect(new Set(answers)).toEqual(new Set(["badRequest"]));
  });

  it("moves from the host's old game to the new one only when they agree, and the old one ends", async () => {
    const { host, first } = await setOwnCode("NASSR");
    const player = await (await newPhone()).connect("NASSR");
    await player.send(join);

    const next = await host.openRoom();
    expect(await host.changeCode(next, "NASSR")).toBe("codeOfYours");
    expect(player.closed).toBeNull();
    expect(await host.changeCode(next, "NASSR", true)).toBeNull();
    await player.until(() => player.closed === CLOSE.noRoom);
    expect((await player.connect(first)).closed).toBe(CLOSE.noRoom);
    expect((await player.connect("NASSR")).view?.people).toEqual([]);
  });

  it("takes the place of an old game's first code in the same way", async () => {
    const host = await newPhone();
    const [old, next] = [await host.openRoom(), await host.openRoom()];
    expect(await host.changeCode(next, old)).toBe("codeOfYours");
    expect(await host.changeCode(next, old, true)).toBeNull();
    const player = await (await newPhone()).connect(old);
    expect(player.code).toBe(old);
    await player.send(join);
    await host.connect(next);
    expect(host.view?.people.map(({ name }) => name)).toEqual(["سالم"]);
  });
});

import { describe, expect, it } from "vitest";

import { CLOSE } from "#protocol/messages.ts";

import { newPhone, setLiveTable } from "./phone.ts";

describe("the addresses of the site", () => {
  it("opens the game at each of its own", async () => {
    const { address } = await newPhone();
    const pages = await Promise.all(["/", "/solo", "/admin", "/?g=ABCDE"].map(path => fetch(address + path)));
    expect(pages.map(({ status }) => status)).toEqual([200, 200, 200, 200]);
    const texts = await Promise.all(pages.map(page => page.text()));
    expect(texts.every(text => text.includes('id="root"'))).toBe(true);
  });

  it("never lets a browser keep an answer for a part that is gone", async () => {
    const { address } = await newPhone();
    const gone = await fetch(`${address}/assets/index-from-last-week.js`);
    expect(gone.status).toBe(404);
    expect(gone.headers.get("cache-control")).toBe("no-store");
  });

  it("leads any other address home", async () => {
    const { address } = await newPhone();
    const lost = await fetch(`${address}/no/such/page`, { redirect: "manual" });
    expect(lost.status).toBe(302);
    expect(new URL(lost.headers.get("location") ?? "").pathname).toBe("/");
  });
});

describe("the door of a room", () => {
  it("says so when there is no such room, or the page is old, or the phone is unknown", async () => {
    const phone = await newPhone();
    expect((await phone.connect("ZZZZZ")).closed).toBe(CLOSE.noRoom);
    expect((await phone.connect("not-a-code")).closed).toBe(CLOSE.noRoom);
    const code = await phone.openRoom();
    expect((await phone.connect(code, { protocol: 0 })).closed).toBe(CLOSE.oldPage);
  });

  it("does not let a player run the game", async () => {
    const { players } = await setLiveTable("أ");
    const [player] = players;
    expect(await player?.send({ type: "startRound" })).toBe("notHost");
    expect(await player?.send({ type: "award", person: player.view?.me ?? "" })).toBe("notHost");
    expect(await player?.send({ type: "takeOver" })).toBe("hostIsHere");
  });

  it("survives nonsense", async () => {
    const { host } = await setLiveTable("أ");
    for (const text of ["", "{", "null", "[]", '{"type":"do"}', '{"type":"do","id":"x","command":{"type":"fly"}}']) {
      host.raw(text);
    }
    host.raw("x".repeat(20_000));
    expect(await host.send({ type: "segment", segment: "quiz" })).toBeNull();
  });

  it("answers a move it cannot read, so that the phone stops sending it", async () => {
    const { host } = await setLiveTable("أ");
    expect(await host.send({ type: "settings", patch: { title: "" } })).toBe("unreadable");
    expect(await host.send({ type: "settings", patch: { title: "لمّتنا" } })).toBeNull();
  });

  it("hangs up on a phone that floods it", async () => {
    const { host } = await setLiveTable("أ");
    for (let message = 0; message < 200; message += 1) host.raw(JSON.stringify({ type: "time", sentAt: 1 }));
    await host.until(() => host.closed !== null);
    expect(host.closed).toBe(CLOSE.tooFast);
  });

  it("limits how many rooms one phone opens", async () => {
    const phone = await newPhone();
    const statuses: number[] = [];
    for (let room = 0; room < 17; room += 1) {
      // oxlint-disable-next-line eslint/no-await-in-loop
      statuses.push((await phone.call("POST", "rooms")).status);
    }
    expect(statuses.filter(status => status === 200)).toHaveLength(15);
    expect(statuses.at(-1)).toBe(429);
  });
});

import { describe, expect, it } from "vitest";

import { newPhone, setLiveTable } from "./phone.ts";

describe.concurrent("the one that plays the nasheed for the room", () => {
  it("is the host's phone, until a screen opens and after it has closed", async () => {
    const { code, host, players } = await setLiveTable("أ", "ب");
    await host.until(() => host.isSpeaker);
    expect(players.map(({ isSpeaker }) => isSpeaker)).toEqual([false, false]);

    const screen = await (await newPhone()).connect(code, { isScreen: true });
    expect(screen.isSpeaker).toBe(true);
    await host.until(() => !host.isSpeaker);
    screen.drop();
    await host.until(() => host.isSpeaker);
  });

  it("is the last screen that opened, when there are two", async () => {
    const { code } = await setLiveTable();
    const first = await (await newPhone()).connect(code, { isScreen: true });
    const second = await (await newPhone()).connect(code, { isScreen: true });
    expect(second.isSpeaker).toBe(true);
    await first.until(() => !first.isSpeaker);
  });

  // why: a computer may run the game in one window and show it on the wall in another, with the same cookie.
  it("is the window with the screen, when the host opens both on one computer", async () => {
    const { code, host } = await setLiveTable();
    const window = await newPhone();
    window.cookie = host.cookie;
    await window.connect(code, { isScreen: true });
    expect(window.isSpeaker).toBe(true);
    await host.until(() => !host.isSpeaker);
  });

  it("is one phone alone, when two of them run the game", async () => {
    const { host, players } = await setLiveTable("أ");
    const [second] = players;
    const person = second?.view?.me ?? "";
    await host.send({ type: "promote", person });
    await second?.until(() => second.view?.isHost === true);
    expect([host.isSpeaker, second?.isSpeaker]).toEqual([true, false]);
    host.drop();
    await second?.until(() => second.isSpeaker);
  });
});

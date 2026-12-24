import { setTimeout as sleep } from "node:timers/promises";

import { describe, expect, it } from "vitest";

import { COUNTRIES } from "#content/countries.ts";

import { setLiveTable } from "./phone.ts";
import type { Phone } from "./pretend-phone.ts";

const pointsOf = ({ view }: Phone, name: string) => view?.people.find(person => person.name === name)?.points;

describe.concurrent("a live room", () => {
  it("shows a question to every phone at once and reveals it by itself", async () => {
    const { host, players } = await setLiveTable("سارة", "فهد", "نورة");
    const [sara, fahad, noura] = players;
    await host.send({ type: "settings", patch: { quizCount: 2, answerSeconds: 20 } });
    await host.send({ type: "segment", segment: "quiz" });
    expect(await host.send({ type: "startRound" })).toBeNull();
    await Promise.all(players.map(phone => phone.until(() => phone.ask !== null)));
    const asks = new Set(players.map(phone => phone.ask?.id));
    expect(asks.size).toBe(1);

    const ask = sara?.ask;
    if (!ask) throw new Error("no question");
    await sleep(ask.opensAt - Date.now() + 30);
    await sara.send({ type: "answer", ask: ask.id, option: 0, at: Date.now() });
    await fahad?.send({ type: "answer", ask: ask.id, option: 1, at: Date.now() });
    await noura?.until(() => noura.ask?.isRevealed === true);
    expect(noura?.ask).toMatchObject({ kind: "choice", isRevealed: true });
    expect(host.view?.stage).toMatchObject({ no: 1, total: 2 });
  });

  it("keeps the game going when the host's page is closed in the middle of a question", async () => {
    const { host, players } = await setLiveTable("أ", "ب");
    const [first] = players;
    await host.send({ type: "settings", patch: { quizCount: 2, answerSeconds: 5 } });
    await host.send({ type: "segment", segment: "quiz" });
    await host.send({ type: "startRound" });
    host.drop();
    await first?.until(() => first.ask?.isRevealed === true, 12_000);
    await first?.until(() => first.view?.stage?.kind === "round" && first.view.stage.no === 2, 9000);
  }, 25_000);

  it("counts points once, whatever the connection does", async () => {
    const { code, host, players } = await setLiveTable("أ", "ب");
    const person = host.view?.people.find(({ name }) => name === "أ")?.id ?? "";
    host.raw(JSON.stringify({ type: "do", id: "same", command: { type: "award", person } }));
    host.drop();
    await sleep(100);
    await host.connect(code);
    await host.send({ type: "award", person }, "same");
    await host.send({ type: "award", person }, "other");
    await players[0]?.until(() => pointsOf(host, "أ") === 20);
    expect(pointsOf(host, "ب")).toBe(0);
  });

  it("remembers a phone that comes back", async () => {
    const { code, players } = await setLiveTable("أ", "ب");
    const [first] = players;
    const me = first?.view?.me;
    first?.drop();
    await sleep(50);
    await first?.connect(code);
    expect(first?.view?.me).toBe(me);
  });

  it("shows a pop to whoever watches, and leaves the other players in peace", async () => {
    const { host, players } = await setLiveTable("أ", "ب");
    const [first, second] = players;
    await host.send({ type: "segment", segment: "balloons" });
    await host.send({ type: "startRound" });
    await first?.until(() => first.ask !== null);
    const ask = first?.ask;
    if (ask?.kind !== "balloons") throw new Error("no balloons");
    const right = (await host.bank()).balloons.find(({ topic }) => topic === ask.topic)?.right ?? [];
    const balloon = ask.balloons.findIndex(({ word }) => right.includes(word));
    const score = () => (host.ask?.kind === "balloons" ? (host.ask.scores?.[first?.view?.me ?? ""] ?? 0) : 0);
    const pop = async (place: number) => {
      const before = score();
      await sleep(ask.opensAt + (ask.balloons[place]?.after ?? 0) + 100 - Date.now());
      expect(await first?.send({ type: "pop", ask: ask.id, balloon: place, at: Date.now() })).toBeNull();
      await host.until(() => score() !== before);
    };
    // why: a room that was quiet for ten seconds is asleep, and it tells every phone again when the first pop wakes it.
    await pop(balloon);
    expect(score()).toBe(2);
    expect(first?.ask).toMatchObject({ mine: [{ balloon, isRight: true }], points: 2, scores: null });
    const heard = second?.views;
    await pop(balloon + 1);
    expect(second?.views).toBe(heard);
  });

  it("keeps a country to itself until the answer is out, and then shows where everyone pressed", async () => {
    const { host, players } = await setLiveTable("أ", "ب");
    const [first, second] = players;
    await host.send({ type: "segment", segment: "globe" });
    await host.send({ type: "startRound" });
    await Promise.all(players.map(phone => phone.until(() => phone.ask !== null)));
    const ask = first?.ask;
    if (ask?.kind !== "globe") throw new Error("no globe");
    const country = (await host.bank()).places.find(({ text }) => text === ask.text)?.country ?? "";
    const near = COUNTRIES.get(country)?.near[0] ?? "";
    await sleep(ask.opensAt - Date.now() + 30);
    expect(await first?.send({ type: "locate", ask: ask.id, country, at: Date.now() })).toBeNull();
    await host.until(() => host.ask?.done.length === 1);
    expect(first?.ask).toMatchObject({ mine: country, isMineRight: null, right: null, picks: [] });
    expect([second?.ask, host.ask]).toMatchObject([
      { mine: null, right: null, picks: [] },
      { right: null, picks: [] },
    ]);
    await second?.send({ type: "locate", ask: ask.id, country: near, at: Date.now() });
    await host.until(() => host.ask?.isRevealed === true);
    expect(host.ask).toMatchObject({
      right: country,
      picks: [
        { country, points: 10 },
        { country: near, points: 3 },
      ],
    });
    expect([pointsOf(host, "أ"), pointsOf(host, "ب")]).toEqual([10, 3]);
  });

  it("gives the race to the earliest tap, not to the best connection", async () => {
    const { host, players } = await setLiveTable("بطيء", "سريع");
    const [slow, quick] = players;
    await host.send({ type: "settings", patch: { fastCount: 1, answerSeconds: 20 } });
    await host.send({ type: "segment", segment: "fast" });
    await host.send({ type: "startRound" });
    await slow?.until(() => slow.ask !== null);
    const ask = slow?.ask;
    if (ask?.kind !== "choice") throw new Error("no question");
    const text = ask.options;
    const { questions } = await host.bank();
    const right = text.indexOf(questions.find(question => question.text === ask.text)?.answer ?? "");
    await sleep(ask.opensAt - Date.now() + 400);
    const tapped = Date.now() - 200;
    await quick?.send({ type: "answer", ask: ask.id, option: right, at: Date.now() });
    await sleep(150);
    await slow?.send({ type: "answer", ask: ask.id, option: right, at: tapped });
    await host.until(() => host.ask?.isRevealed === true);
    expect([pointsOf(host, "بطيء"), pointsOf(host, "سريع")]).toEqual([10, 0]);
  });
});

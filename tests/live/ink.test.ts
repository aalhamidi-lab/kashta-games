import { describe, expect, it } from "vitest";

import { newPhone, setLiveTable } from "./phone.ts";

const line = (x: number) => ({ color: 0, size: 0, points: [x, 10, x, 200] });

const startDrawing = async () => {
  const { code, host, players } = await setLiveTable("أ", "ب", "ج");
  await host.send({ type: "segment", segment: "sketch" });
  await host.send({ type: "startRound" });
  const stageOn = (phone: typeof host) => (phone.view?.stage?.kind === "sketch" ? phone.view.stage : null);
  await Promise.all(players.map(phone => phone.until(() => stageOn(phone) !== null)));
  const artist = players.find(phone => phone.view?.me === stageOn(phone)?.artist);
  const sketch = artist === undefined ? null : stageOn(artist);
  if (artist === undefined || sketch === null) throw new Error("nobody draws");
  await artist.send({ type: "takeTurn", game: sketch.id, no: sketch.no });
  await Promise.all([host, ...players].map(phone => phone.until(() => stageOn(phone)?.step === "drawing")));
  return { code, host, artist, others: players.filter(one => one !== artist), paper: stageOn(artist)?.paper ?? "" };
};

describe.concurrent("a drawing on its way", () => {
  it("reaches everyone, and whoever opens the page in the middle of it", async () => {
    const { code, host, artist, others, paper } = await startDrawing();
    artist.ink({ paper, no: 0, lines: [line(1), line(2)] });
    artist.ink({ paper, no: 2, lines: [line(3)] });
    artist.ink({ paper, no: 1, lines: [line(4)] });
    const wanted = [line(1), line(4)];
    const hasIt = ({ drawing }: typeof host) => JSON.stringify(drawing.lines) === JSON.stringify(wanted);
    await Promise.all([host, ...others].map(phone => phone.until(() => hasIt(phone))));
    const screen = await (await newPhone()).connect(code, { isScreen: true });
    await screen.until(() => hasIt(screen));
  });

  it("is taken from nobody but whoever draws, and on no other paper", async () => {
    const { host, artist, others, paper } = await startDrawing();
    const [first = host] = others;
    first.ink({ paper, no: 0, lines: [line(9)] });
    host.ink({ paper, no: 0, lines: [line(9)] });
    artist.ink({ paper: "another", no: 0, lines: [line(9)] });
    // why: an answer comes after everything that was sent before it, so what is not here by then was refused.
    await Promise.all([first, host, artist].map(phone => phone.send({ type: "undo" })));
    artist.ink({ paper, no: 0, lines: [line(1)] });
    await Promise.all([host, ...others].map(phone => phone.until(() => phone.drawing.lines.length > 0)));
    for (const phone of [host, ...others]) expect(phone.drawing.lines).toEqual([line(1)]);
  });
});

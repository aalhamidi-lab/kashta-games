import { describe, expect, it } from "vitest";

import { setLiveTable } from "./phone.ts";
import type { Phone } from "./pretend-phone.ts";

const bluffOf = ({ view }: Phone) => (view?.stage?.kind === "bluff" ? view.stage : null);

// what: everyone writes, and the answers as each phone gets them, with how long the last writer waited for them.
const answersTo = async (...texts: string[]) => {
  const { host, players } = await setLiveTable(...texts.map((_, at) => `لاعب ${at + 1}`));
  await host.send({ type: "segment", segment: "bluff" });
  expect(await host.send({ type: "startRound" })).toBeNull();
  await Promise.all(players.map(phone => phone.until(() => bluffOf(phone)?.step === "writing")));
  const { id: game, no } = bluffOf(host) ?? { id: "", no: 0 };
  const sent = players.map((phone, at) =>
    phone.send({ type: "writeLie", game, no, person: phone.view?.me ?? "", text: texts[at] ?? "" })
  );
  expect(await Promise.all(sent)).toEqual(texts.map(() => null));
  const from = Date.now();
  await host.until(() => bluffOf(host)?.step === "checking");
  return { shown: bluffOf(host)?.answers.map(({ text }) => text) ?? [], waited: Date.now() - from };
};

describe.concurrent("answers that the model compares", () => {
  it("puts two that mean the same up once", async () => {
    const { shown, waited } = await answersTo("غترة", "شماغ", "خيمة");
    expect(shown).toEqual(expect.arrayContaining(["غترة", "خيمة"]));
    expect(shown).not.toContain("شماغ");
    expect(waited).toBeLessThan(1500);
  });

  it("goes on by our own rules when the model fails", async () => {
    const { shown, waited } = await answersTo("خربان", "شماغ", "خيمة");
    expect(shown).toEqual(expect.arrayContaining(["خربان", "شماغ", "خيمة"]));
    expect(waited).toBeLessThan(1500);
  });

  it("waits two seconds for a slow model and no longer", async () => {
    const { shown, waited } = await answersTo("سلحفاة", "غترة", "شماغ");
    expect(shown).toEqual(expect.arrayContaining(["سلحفاة", "غترة", "شماغ"]));
    expect(waited).toBeLessThan(3000);
  });
});

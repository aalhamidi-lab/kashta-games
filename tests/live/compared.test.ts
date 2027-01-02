import { expect, it } from "vitest";

import { setLiveTable } from "./phone.ts";
import type { Phone } from "./pretend-phone.ts";

const bluffOf = ({ view }: Phone) => (view?.stage?.kind === "bluff" ? view.stage : null);

// why: the site allows sixty new rooms from one address, and the other tests need nearly all of them.
it("puts two that mean the same up once, and goes by our own rules when the model fails or is slow", async () => {
  const { host, players } = await setLiveTable("أ", "ب", "ج");
  await host.send({ type: "segment", segment: "bluff" });
  expect(await host.send({ type: "startRound" })).toBeNull();

  const push = async () => {
    const { id: game, no, step } = bluffOf(host) ?? { id: "", no: 0, step: "over" };
    return host.send({ type: "push", game, step: `${step}${no}` });
  };
  const answersTo = async (question: number, ...texts: string[]) => {
    const isOpen = (phone: Phone) => bluffOf(phone)?.step === "writing" && bluffOf(phone)?.no === question;
    await Promise.all(players.map(phone => phone.until(() => isOpen(phone))));
    const game = bluffOf(host)?.id ?? "";
    const sent = players.map((phone, at) =>
      phone.send({ type: "writeLie", game, no: question, person: phone.view?.me ?? "", text: texts[at] ?? "" })
    );
    expect(await Promise.all(sent)).toEqual([null, null, null]);
    const from = Date.now();
    const wasMixing = bluffOf(host)?.isMixing;
    await host.until(() => bluffOf(host)?.step === "checking");
    expect(wasMixing).toBe(true);
    const waited = Date.now() - from;
    const shown = bluffOf(host)?.answers.map(({ text }) => text) ?? [];
    await push();
    await push();
    await push();
    return { shown, waited };
  };

  const same = await answersTo(1, "غترة", "شماغ", "خيمة");
  expect(same.shown).toEqual(expect.arrayContaining(["غترة", "خيمة"]));
  expect(same.shown).not.toContain("شماغ");
  expect(same.waited).toBeLessThan(1500);

  const broken = await answersTo(2, "خربان", "شماغ", "غترة");
  expect(broken.shown).toEqual(expect.arrayContaining(["خربان", "شماغ", "غترة"]));
  expect(broken.waited).toBeLessThan(1500);

  const slow = await answersTo(3, "سلحفاة", "شماغ", "غترة");
  expect(slow.shown).toEqual(expect.arrayContaining(["سلحفاة", "شماغ", "غترة"]));
  expect(slow.waited).toBeGreaterThan(3500);
  expect(slow.waited).toBeLessThan(5000);
});

import { describe, expect, test } from "bun:test";

import { nextFastQuestion, revealFast, startFast, stopFast } from "@/modules/game/fast";
import { contentOf, gameOf, inputsAt, NOW, questionOf } from "@/modules/game/test/fixtures";

const CONTENT = contentOf({ questions: [questionOf("سؤال ١"), questionOf("سؤال ٢")] }, { qtime: 30, fcount: 2 });

const started = () => startFast(gameOf(["saad", "noura"]), CONTENT, inputsAt());

describe("fastest answer", () => {
  test("the server is told which of the six options is right", () => {
    const { game, secret } = started();
    const q = game.fast?.q;
    expect(q?.opts).toHaveLength(6);
    expect(secret).toEqual({ rid: q?.rid ?? "", i: q?.opts.indexOf("الصح") ?? -1 });
  });

  test("the clock starts after the countdown", () => {
    expect(started().game.fast?.q).toMatchObject({ go: NOW + 3000, end: NOW + 33_000 });
  });

  test("the winner alone earns ten", () => {
    const revealed = revealFast(started().game, { name: "noura", at: NOW }, CONTENT.bank, NOW);
    expect(revealed.scores).toEqual({ noura: 10 });
    expect(revealed.fast?.q).toMatchObject({ done: true, a: "الصح", ref: "المرجع", winner: "noura" });
    expect(revealFast(revealed, { name: "noura", at: NOW }, CONTENT.bank, NOW)).toEqual(revealed);
  });

  test("a question nobody got gives nothing", () => {
    const revealed = revealFast(started().game, null, CONTENT.bank, NOW);
    expect(revealed.hist).toEqual([]);
    expect(revealed.fast?.q).toMatchObject({ done: true, winner: null });
  });

  test("the round ends by itself after the last question", () => {
    const first = revealFast(started().game, null, CONTENT.bank, NOW);
    expect(first.fast).toMatchObject({ active: true, n: 1, total: 2 });

    const second = nextFastQuestion(first, CONTENT, inputsAt()).game;
    expect(revealFast(second, null, CONTENT.bank, NOW).fast).toMatchObject({ active: false, n: 2 });
  });

  test("stopping it takes an open question away and leaves a revealed one", () => {
    const { game } = started();
    expect(stopFast(game).fast).toMatchObject({ active: false, q: null });
    expect(stopFast(revealFast(game, null, CONTENT.bank, NOW)).fast?.q).not.toBeNull();
  });

  test("a bank without questions has no secret to send", () => {
    expect(startFast(gameOf(["saad"]), contentOf({}), inputsAt()).secret).toBeNull();
  });
});

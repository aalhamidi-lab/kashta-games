import { describe, expect, test } from "bun:test";

import { nextStep } from "@/modules/game/director";
import { revealFast, startFast } from "@/modules/game/fast";
import type { Blocked, Game, Segment, Signals } from "@/modules/game/game.types";
import { revealPuzzle, startPuzzles } from "@/modules/game/puzzle";
import { revealQuiz, startQuiz, stopQuiz } from "@/modules/game/quiz";
import { subjectOf } from "@/modules/game/segments";
import { closeTalk, drawTurn, startTalk } from "@/modules/game/talk";
import { contentOf, gameOf, inputsAt, NOW, questionOf, signalsFor } from "@/modules/game/test/fixtures";

const CONTENT = contentOf(
  {
    questions: [questionOf("سؤال ١"), questionOf("سؤال ٢")],
    topics: ["السفر"],
    polls: [
      { text: "موقف ١", options: ["أ", "ب"] },
      { text: "موقف ٢", options: ["أ", "ب"] },
    ],
    words: [
      { hint: "تلميح", word: "سالفة" },
      { hint: "تلميح", word: "ضيافة" },
    ],
    lines: [
      { verse: "أول | ثاني", poet: "" },
      { verse: "ثالث | رابع", poet: "" },
    ],
  },
  { qtime: 30, dur: 60, rtime: 10 }
);
const NAMES = ["saad", "noura", "khalid"];
const LATER = NOW + 600_000;

const ready = (mode: Segment) => gameOf(NAMES, { mode });
const orThrow = (result: Game | Blocked): Game => {
  if (typeof result === "string") throw new Error(result);
  return result;
};

const asking = (mode: "quiz" | "poll"): Game => orThrow(startQuiz(ready(mode), CONTENT, inputsAt()));
const racing = (): Game => startFast(ready("fast"), CONTENT, inputsAt()).game;
const puzzling = (mode: "word" | "line"): Game => startPuzzles(ready(mode), CONTENT, inputsAt()).game;
const telling = (): Game => startTalk(orThrow(drawTurn(ready("talk"), CONTENT, inputsAt())), NOW);
const rating = (): Game => closeTalk(telling(), NOW);

const stepWith = (game: Game, signals: Partial<Signals> = {}, now = NOW) =>
  nextStep(game, signalsFor(subjectOf(game) ?? "", signals), now)?.type;

const WINNER = { name: "saad", at: NOW };

describe("a turn moves on", () => {
  test("when its time is up or the speaker says they are finished", () => {
    expect(stepWith(telling())).toBeUndefined();
    expect(stepWith(telling(), {}, NOW + 60_000)).toBe("closeTalk");
    expect(stepWith(telling(), { finished: true })).toBe("closeTalk");
  });

  test("when everyone with a phone but the speaker has rated, or time is up", () => {
    expect(stepWith(rating(), { rated: 1 })).toBeUndefined();
    expect(stepWith(rating(), { rated: 2 })).toBe("closeRating");
    expect(stepWith(rating(), {}, NOW + 10_000)).toBe("closeRating");
  });

  test("a speaker without a phone leaves every phone to rate", () => {
    const game = { ...rating(), manual: ["saad"] };
    expect(stepWith(game, { rated: 2 })).toBeUndefined();
    expect(stepWith(game, { rated: 3 })).toBe("closeRating");
  });
});

describe("a question moves on", () => {
  test("once all but one have answered, or time is up", () => {
    expect(stepWith(asking("quiz"), { answered: 1 })).toBeUndefined();
    expect(stepWith(asking("quiz"), { answered: 2 })).toBe("revealQuiz");
    expect(stepWith(asking("quiz"), {}, NOW + 30_000)).toBe("revealQuiz");
  });

  test("to the next one six seconds after its reveal", () => {
    const revealed = revealQuiz(asking("quiz"), [], CONTENT.bank, NOW);
    expect(stepWith(revealed, {}, NOW + 5999)).toBeUndefined();
    expect(stepWith(revealed, {}, NOW + 6000)).toBe("nextQuiz");
    expect(stepWith(stopQuiz(revealed), {}, LATER)).toBeUndefined();
  });

  test("a poll waits for every vote, then for the host", () => {
    expect(stepWith(asking("poll"), { answered: 2 })).toBeUndefined();
    expect(stepWith(asking("poll"), { answered: 3 })).toBe("revealQuiz");
    expect(stepWith(revealQuiz(asking("poll"), [], CONTENT.bank, NOW), {}, LATER)).toBeUndefined();
  });
});

describe("a race moves on", () => {
  test("at the first right answer, when all have tried, or at the end", () => {
    expect(stepWith(racing(), { tried: 2 })).toBeUndefined();
    expect(stepWith(racing(), { winner: WINNER })).toBe("revealFast");
    expect(stepWith(racing(), { tried: 3 })).toBe("revealFast");
    expect(stepWith(racing(), {}, NOW + 33_000)).toBe("revealFast");
    expect(stepWith(revealFast(racing(), null, CONTENT.bank, NOW), {}, NOW + 6000)).toBe("nextFast");
  });
});

describe("a puzzle moves on", () => {
  test("a word opens its letters as they come due", () => {
    const game = puzzling("word");
    expect(nextStep(game, signalsFor(""), NOW + 3000 + 6000)).toEqual({ type: "showLetters", count: 1 });
  });

  test("a word ends at the first right guess, a verse lets the others finish", () => {
    expect(stepWith(puzzling("word"), { winner: WINNER, tried: 1 })).toBe("revealPuzzle");
    expect(stepWith(puzzling("line"), { winner: WINNER, tried: 1 })).toBeUndefined();
    expect(stepWith(puzzling("line"), { winner: WINNER, tried: 3 })).toBe("revealPuzzle");
  });

  test("to the next one eight seconds after its reveal", () => {
    const revealed = revealPuzzle(puzzling("line"), { winner: null, right: [] }, CONTENT.bank, NOW);
    expect(stepWith(revealed, {}, NOW + 7999)).toBeUndefined();
    expect(stepWith(revealed, {}, NOW + 8000)).toBe("nextPuzzle");
  });
});

describe("what does not move the game", () => {
  test("answers to an earlier question", () => {
    expect(nextStep(asking("quiz"), signalsFor("earlier", { answered: 3 }), NOW)).toBeNull();
    expect(nextStep(racing(), signalsFor("earlier", { winner: WINNER }), NOW)).toBeNull();
  });

  test("a segment that is not on stage", () => {
    expect(stepWith({ ...asking("quiz"), mode: "idle" }, {}, LATER)).toBeUndefined();
    expect(stepWith({ ...asking("quiz"), mode: "poll" }, {}, LATER)).toBeUndefined();
  });

  test("a room without a single phone waits for time, not for answers", () => {
    expect(stepWith({ ...asking("quiz"), devs: 0 })).toBeUndefined();
    expect(stepWith({ ...racing(), devs: 0 })).toBeUndefined();
  });
});

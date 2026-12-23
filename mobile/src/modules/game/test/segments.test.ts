import { describe, expect, test } from "bun:test";

import type { Game, TalkTurn } from "@/modules/game/game.types";
import { revealPuzzle, startPuzzles, stopPuzzles } from "@/modules/game/puzzle";
import { revealQuiz, startQuiz, stopQuiz } from "@/modules/game/quiz";
import { isInPlay, selectSegment, settledSubjectOf, subjectOf, turnOnStage } from "@/modules/game/segments";
import { contentOf, gameOf, inputsAt, NOW, questionOf } from "@/modules/game/test/fixtures";

const content = contentOf({ questions: [questionOf("سؤال")], words: [{ hint: "تلميح", word: "سالفة" }] });

const turnIn = (phase: TalkTurn["phase"]): Game =>
  gameOf(["saad"], {
    mode: "story",
    talk: { phase, tid: "t1", no: 4, deck: "story", name: "saad", kind: "txt", ref: "", text: "", dur: 60, rtime: 10 },
  });

const quizRunning = (): Game => {
  const game = startQuiz(gameOf(["saad"], { mode: "quiz" }), content, inputsAt());
  if (typeof game === "string") throw new Error(game);
  return game;
};

const puzzleRunning = (): Game => startPuzzles(gameOf(["saad"], { mode: "word" }), content, inputsAt()).game;

describe("switching segments", () => {
  test("a finished turn leaves the stage but the order of speakers carries on", () => {
    const game = selectSegment(turnIn("done"), "wisdom");
    expect(turnOnStage(game)).toBeNull();
    expect(game.talk?.no).toBe(4);
  });

  test("a turn being told or rated survives the switch", () => {
    expect(selectSegment(turnIn("talk"), "wisdom").talk).toEqual(turnIn("talk").talk);
    expect(selectSegment(turnIn("rate"), "wisdom").talk).toEqual(turnIn("rate").talk);
  });

  test("coming back to the same segment leaves its turn on stage", () => {
    const back = selectSegment({ ...turnIn("done"), mode: "idle" }, "story");
    expect(turnOnStage(back)).toMatchObject({ name: "saad", phase: "done" });
  });

  test("an open question waits for its segment to come back, a closed one is dropped", () => {
    const open = quizRunning();
    expect(selectSegment(open, "poll").quiz).toEqual(open.quiz);
    expect(selectSegment(stopQuiz(open), "poll").quiz).toBeNull();
    expect(selectSegment(stopQuiz(open), "quiz").quiz).not.toBeNull();
  });

  test("an open puzzle waits for its segment to come back, a closed one is dropped", () => {
    const open = puzzleRunning();
    expect(selectSegment(open, "line").puz).toEqual(open.puz);
    expect(selectSegment(stopPuzzles(open), "line").puz).toBeNull();
    expect(selectSegment(stopPuzzles(open), "word").puz).not.toBeNull();
  });
});

describe("what players are answering", () => {
  test("it is whatever the segment on stage asks", () => {
    const game = { ...puzzleRunning(), quiz: quizRunning().quiz };
    expect(subjectOf(game)).toBe(game.puz?.q?.rid ?? "");
    expect(subjectOf({ ...game, mode: "quiz" })).toBe(game.quiz?.q?.qid ?? "");
    expect(subjectOf({ ...game, mode: "idle" })).toBeNull();
  });
});

describe("the moment phones ring", () => {
  test("a turn rings once its speaker finishes, and is the same moment until the next turn", () => {
    expect(settledSubjectOf(turnIn("ready"))).toBeNull();
    expect(settledSubjectOf(turnIn("talk"))).toBeNull();
    expect(settledSubjectOf(turnIn("rate"))).toBe("t1");
    expect(settledSubjectOf(turnIn("done"))).toBe("t1");
  });

  test("a question or a puzzle rings with its answer", () => {
    const quiz = quizRunning();
    expect(settledSubjectOf(quiz)).toBeNull();
    expect(settledSubjectOf(revealQuiz(quiz, [], content.bank, NOW))).toBe(quiz.quiz?.q?.qid ?? "");

    const puzzle = puzzleRunning();
    expect(settledSubjectOf(puzzle)).toBeNull();
    const solved = revealPuzzle(puzzle, { winner: null, right: [] }, content.bank, NOW);
    expect(settledSubjectOf(solved)).toBe(puzzle.puz?.q?.rid ?? "");
  });
});

describe("whether leaving would interrupt the group", () => {
  test("it would while someone speaks or a round runs, and not once they are over", () => {
    expect(isInPlay(turnIn("talk"))).toBe(true);
    expect(isInPlay(turnIn("done"))).toBe(false);
    expect(isInPlay(quizRunning())).toBe(true);
    expect(isInPlay(stopQuiz(quizRunning()))).toBe(false);
  });
});

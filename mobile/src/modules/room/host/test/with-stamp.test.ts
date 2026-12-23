import { describe, expect, test } from "bun:test";

import { drawTurn, startFast, startPuzzles, startQuiz, startTalk, type Blocked, type Game } from "@/modules/game";
import { contentOf, gameOf, inputsAt, NOW, questionOf } from "@/modules/game/test/fixtures";
import { withStamp } from "@/modules/room/host/with-stamp";

const CONTENT = contentOf({
  questions: [questionOf("سؤال")],
  topics: ["السفر"],
  words: [{ hint: "طائر", word: "صقر" }],
});
const LATER = NOW + 99_000;

const ready = gameOf(["saad"]);
const orThrow = (game: Game | Blocked) => {
  if (typeof game === "string") throw new Error(game);
  return game;
};

const quiz = orThrow(startQuiz(ready, CONTENT, inputsAt()));
const fast = startFast(ready, CONTENT, inputsAt()).game;
const puzzle = startPuzzles(ready, CONTENT, inputsAt()).game;
const talk = startTalk(orThrow(drawTurn(ready, CONTENT, inputsAt())), NOW);

describe("the server's time replaces the phone's guess", () => {
  test("for the question or the turn it is about", () => {
    expect(withStamp(quiz, { q: { qid: quiz.quiz?.q?.qid ?? "", end: LATER } }).quiz?.q?.end).toBe(LATER);
    expect(withStamp(fast, { f: { rid: fast.fast?.q?.rid ?? "", go: 1, end: LATER } }).fast?.q).toMatchObject({
      go: 1,
      end: LATER,
    });
    expect(withStamp(puzzle, { z: { rid: puzzle.puz?.q?.rid ?? "", go: 1, end: LATER } }).puz?.q).toMatchObject({
      go: 1,
      end: LATER,
    });
    const { tid } = talk.talk?.phase === "talk" ? talk.talk : { tid: "" };
    expect(withStamp(talk, { t: { tid, end: LATER } }).talk).toMatchObject({ phase: "talk", end: LATER });
  });

  test("and never for one that has already gone", () => {
    const stamp = {
      q: { qid: "gone", end: LATER },
      f: { rid: "gone", go: 1, end: LATER },
      z: { rid: "gone", go: 1, end: LATER },
      t: { tid: "gone", end: LATER },
    };
    for (const game of [quiz, fast, puzzle, talk]) expect(withStamp(game, stamp)).toEqual(game);
  });
});

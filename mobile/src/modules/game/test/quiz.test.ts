import { describe, expect, test } from "bun:test";

import { VERSE_CATEGORY, type Content } from "@/modules/content";
import type { Game, QuizKind } from "@/modules/game/game.types";
import { answersToClose, nextQuizQuestion, revealQuiz, startQuiz, stopQuiz } from "@/modules/game/quiz";
import { contentOf, gameOf, inputsAt, NOW, questionOf } from "@/modules/game/test/fixtures";

const CONTENT = contentOf(
  {
    questions: [questionOf("سؤال ١"), questionOf("سؤال ٢")],
    polls: [{ text: "موقف", options: ["أ", "ب"] }],
  },
  { qcount: 2, qtime: 30 }
);

const started = (kind: QuizKind, content: Content = CONTENT): Game => {
  const game = startQuiz(gameOf(["saad", "noura", "khalid"], { mode: kind }), content, inputsAt());
  if (typeof game === "string") throw new Error(game);
  return game;
};

const askedWith = (content: Content, kind: QuizKind = "quiz") => started(kind, content).quiz?.q?.q;

describe("asking", () => {
  test("a question offers its answer among four options", () => {
    const q = started("quiz").quiz?.q;
    expect(q?.opts).toHaveLength(4);
    expect(q?.opts).toContain("الصح");
    expect(q?.end).toBe(NOW + 30_000);
  });

  test("verses stay out of the quiz, and the difficulty does not touch them", () => {
    const verse = questionOf("آية", { category: VERSE_CATEGORY, level: 1 });
    const content = contentOf({ questions: [verse, questionOf("سؤال", { level: 1 })] }, { lvl: "3" });
    expect(askedWith(content)).toBe("سؤال");
    expect(askedWith(content, "verse")).toBe("آية");
    expect(startQuiz(gameOf([], { mode: "quiz" }), contentOf({ questions: [verse] }), inputsAt())).toBe("noContent");
  });

  test("only the chosen categories and difficulty come up", () => {
    const questions = [
      questionOf("تاريخ سهل", { level: 1 }),
      questionOf("تاريخ صعب", { level: 3 }),
      questionOf("علوم صعب", { category: "علوم", level: 3 }),
      questionOf("بدون صعوبة", { level: null }),
    ];
    expect(askedWith(contentOf({ questions }, { cats: ["تاريخ"], lvl: "3" }))).toBe("تاريخ صعب");
    expect(askedWith(contentOf({ questions }, { cats: ["علوم"], lvl: "1" }))).toBe("علوم صعب");
    expect(askedWith(contentOf({ questions }, { lvl: "2" }))).toBe("بدون صعوبة");
  });
});

describe("closing a question", () => {
  test("the last one to answer is the one who misses it, except in a poll", () => {
    const three = gameOf(["saad", "noura", "khalid"]);
    expect(answersToClose(three, false)).toBe(2);
    expect(answersToClose(three, true)).toBe(3);
    expect(answersToClose(gameOf(["saad", "noura"]), false)).toBe(1);
    expect(answersToClose(gameOf(["saad"]), false)).toBe(1);
  });

  test("everyone who was right earns ten, listed in the order they answered", () => {
    const game = started("quiz");
    const right = game.quiz?.q?.opts.indexOf("الصح") ?? -1;
    const answers = [
      { name: "noura", i: right, at: 20 },
      { name: "saad", i: right, at: 10 },
      { name: "khalid", i: right + 1, at: 5 },
    ];
    const revealed = revealQuiz(game, answers, CONTENT.bank, NOW);
    expect(revealed.quiz?.q).toMatchObject({ rev: true, a: "الصح", ref: "المرجع", win: ["saad", "noura"] });
    expect(revealed.scores).toEqual({ saad: 10, noura: 10 });
    expect(revealed.quiz?.next).toBe(NOW + 6000);
  });

  test("a poll counts the votes and gives no points", () => {
    const votes = [
      { name: "saad", i: 1, at: 1 },
      { name: "noura", i: 1, at: 2 },
      { name: "khalid", i: 0, at: 3 },
    ];
    const revealed = revealQuiz(started("poll"), votes, CONTENT.bank, NOW);
    expect(revealed.quiz?.q).toMatchObject({ rev: true, counts: [1, 2] });
    expect(revealed.scores).toEqual({});
  });

  test("a question is revealed once, however many times it is asked for", () => {
    const answers = [{ name: "saad", i: started("quiz").quiz?.q?.opts.indexOf("الصح") ?? -1, at: 1 }];
    const once = revealQuiz(started("quiz"), answers, CONTENT.bank, NOW);
    expect(revealQuiz(once, answers, CONTENT.bank, NOW + 1)).toEqual(once);
  });
});

describe("the round", () => {
  test("it ends by itself after the last question", () => {
    const first = revealQuiz(started("quiz"), [], CONTENT.bank, NOW);
    expect(first.quiz).toMatchObject({ active: true, n: 1, total: 2 });

    const last = revealQuiz(nextQuizQuestion(first, CONTENT, inputsAt()), [], CONTENT.bank, NOW);
    expect(last.quiz).toMatchObject({ active: false, n: 2 });
  });

  test("stopping it takes an open question away and leaves a revealed one", () => {
    expect(stopQuiz(started("quiz")).quiz).toMatchObject({ active: false, q: null });
    expect(stopQuiz(revealQuiz(started("quiz"), [], CONTENT.bank, NOW)).quiz?.q).not.toBeNull();
  });
});

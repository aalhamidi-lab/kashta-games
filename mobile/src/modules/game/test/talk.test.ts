import { describe, expect, test } from "bun:test";

import type { Content } from "@/modules/content";
import type { Game, TalkDeck, TalkTurn } from "@/modules/game/game.types";
import { changeTopic, closeRating, closeTalk, drawTurn, startTalk } from "@/modules/game/talk";
import { contentOf, gameOf, inputsAt, NOW } from "@/modules/game/test/fixtures";

const CONTENT = contentOf(
  { topics: ["السفر", "المطر"], images: ["img1"], stories: ["قصة"], wisdom: ["حكمة"] },
  { dur: 60, rtime: 10 }
);

const drawn = (game: Game, content: Content = CONTENT): { game: Game; turn: TalkTurn } => {
  const next = drawTurn(game, content, inputsAt());
  if (typeof next === "string" || next.talk === null || next.talk.phase === "none") throw new Error("no turn drawn");
  return { game: next, turn: next.talk };
};

const telling = (deck: TalkDeck) => startTalk(drawn(gameOf(["saad", "noura"], { mode: deck })).game, NOW);

const speakers = (game: Game, turns: number): string[] => {
  if (turns === 0) return [];
  const next = drawn(game);
  return [next.turn.name, ...speakers(next.game, turns - 1)];
};

describe("drawing a turn", () => {
  test("speakers follow the order they joined in, round after round", () => {
    const game = gameOf(["saad", "noura", "khalid"], { mode: "talk" });
    expect(speakers(game, 5)).toEqual(["saad", "noura", "khalid", "saad", "noura"]);
  });

  test("it needs players, and a kind word needs someone to say it about", () => {
    expect(drawTurn(gameOf([], { mode: "talk" }), CONTENT, inputsAt())).toBe("noPlayers");
    expect(drawTurn(gameOf(["saad"], { mode: "kind" }), CONTENT, inputsAt())).toBe("needsTwoPlayers");
  });

  test("a segment with nothing in the bank says so", () => {
    expect(drawTurn(gameOf(["saad"], { mode: "story" }), contentOf({}), inputsAt())).toBe("noContent");
  });

  test("a kind word is never about the speaker", () => {
    const { turn } = drawn(gameOf(["saad", "noura"], { mode: "kind" }));
    expect([turn.name, turn.ref]).toEqual(["saad", "noura"]);
  });

  test("the host's choice of pictures or topics decides what comes up", () => {
    const kindsWith = (src: "mix" | "img" | "txt", images = ["img1"]) => {
      const content = contentOf({ topics: ["السفر"], images }, { src });
      const first = drawn(gameOf(["saad"], { mode: "talk" }), content);
      return [first.turn.kind, drawn(first.game, content).turn.kind].sort((a, b) => a.localeCompare(b));
    };
    expect(kindsWith("txt")).toEqual(["txt", "txt"]);
    expect(kindsWith("img")).toEqual(["img", "img"]);
    expect(kindsWith("mix")).toEqual(["img", "txt"]);
    expect(kindsWith("img", [])).toEqual(["txt", "txt"]);
  });

  test("the topic can change until the talk starts", () => {
    const { game, turn } = drawn(gameOf(["saad"], { mode: "talk" }));
    expect(changeTopic(game, CONTENT, inputsAt()).talk).toMatchObject({ tid: turn.tid, name: "saad", phase: "ready" });
    expect(changeTopic(game, CONTENT, inputsAt()).talk).not.toMatchObject({ ref: turn.ref });

    const started = startTalk(game, NOW);
    expect(changeTopic(started, CONTENT, inputsAt())).toEqual(started);
  });
});

describe("ending a turn", () => {
  test("a story goes to its rating, a kind word is done", () => {
    expect(closeTalk(telling("story"), NOW).talk).toMatchObject({ phase: "rate", rateEnd: NOW + 10_000 });
    expect(closeTalk(telling("kind"), NOW).talk?.phase).toBe("done");
  });

  test("the speaker earns the average of the others, not their own rating", () => {
    const rated = closeRating(closeTalk(telling("story"), NOW), [
      { name: "saad", v: 1 },
      { name: "noura", v: 8 },
      { name: "khalid", v: 9 },
      { name: "huda", v: 9 },
    ]);
    expect(rated.talk).toMatchObject({ phase: "done", n: 3, avg: 8.7 });
    expect(rated.scores).toEqual({ saad: 8.7 });
  });

  test("a turn nobody rated earns nothing", () => {
    const rated = closeRating(closeTalk(telling("story"), NOW), []);
    expect(rated.talk).toMatchObject({ phase: "done", n: 0 });
    expect(rated.hist).toEqual([]);
  });
});

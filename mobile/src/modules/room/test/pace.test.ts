import { describe, expect, test } from "bun:test";

import { newGame, startPuzzles, type Game } from "@/modules/game";
import { contentOf, gameOf, inputsAt } from "@/modules/game/test/fixtures";
import { paceOf } from "@/modules/room/pace";

const COUNTDOWN_MS = 3000;
const CONTENT = contentOf({ words: [{ hint: "طائر", word: "صقر" }] });

const turnIn = (phase: "ready" | "rate"): Game =>
  gameOf(["saad"], {
    mode: "talk",
    talk: { phase, tid: "t", no: 0, deck: "talk", name: "saad", kind: "txt", ref: "", text: "", dur: 60, rtime: 10 },
  });

describe("how often a player's phone asks the server", () => {
  test("a resting phone always sees a countdown before it ends", () => {
    expect(paceOf(newGame())).toBeLessThan(COUNTDOWN_MS);
    expect(paceOf(null)).toBeLessThan(COUNTDOWN_MS);
  });

  test("it asks more often while people answer or rate", () => {
    const answering = startPuzzles(gameOf(["saad"], { mode: "word" }), CONTENT, inputsAt()).game;
    expect(paceOf(answering)).toBeLessThan(paceOf(turnIn("ready")));
    expect(paceOf(turnIn("rate"))).toBe(paceOf(answering));
  });
});

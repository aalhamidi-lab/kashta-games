import { describe, expect, test } from "bun:test";

import { addPoints, clearPoints, leaderOf, scoreRows, undoPoints } from "@/modules/game/scores";
import { gameOf } from "@/modules/game/test/fixtures";

describe("scores", () => {
  test("points add up to one decimal, the way the scoreboard shows them", () => {
    const game = addPoints(addPoints(gameOf(["saad"]), "saad", 0.1), "saad", 0.2);
    expect(game.scores).toEqual({ saad: 0.3 });
  });

  test("undo takes back the last points only, and does nothing once there are none", () => {
    const game = addPoints(addPoints(gameOf(["saad", "noura"]), "saad", 10), "noura", 7.5);
    const undone = undoPoints(game);
    expect(undone.scores).toEqual({ saad: 10, noura: 0 });
    expect(undoPoints(undoPoints(undone)).scores).toEqual({ saad: 0, noura: 0 });
  });

  test("points cleared cannot come back through undo", () => {
    expect(undoPoints(clearPoints(addPoints(gameOf(["saad"]), "saad", 10))).scores).toEqual({});
  });

  test("the table runs from the highest, with those who left still in it", () => {
    const game = gameOf(["saad", "noura"], { scores: { noura: 5, khalid: 20 } });
    expect(scoreRows(game)).toEqual([
      { name: "khalid", points: 20 },
      { name: "noura", points: 5 },
      { name: "saad", points: 0 },
    ]);
  });

  test("nobody leads before the first points", () => {
    const game = gameOf(["saad", "noura"]);
    expect(leaderOf(game)).toBeNull();
    expect(leaderOf(addPoints(addPoints(game, "saad", 10), "noura", 20))).toEqual({ name: "noura", points: 20 });
  });
});

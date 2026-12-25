import { describe, expect, it } from "vitest";

import { startOfMaze, steered, tickOf, type Board } from "#web/stage/maze/maze-play.ts";

const WALL = "#######";
const HALL = { grid: [WALL, "#.....#", WALL, WALL, WALL, WALL, WALL], start: 8, scorpions: [12], date: null };

const after = (ticks: number, board: Board) =>
  Array.from({ length: ticks }).reduce<Board>(before => tickOf(HALL, before), board);

describe("the maze on a phone", () => {
  it("keeps the scorpion still until the lizard takes its first step", () => {
    const start = startOfMaze(HALL);
    expect(after(50, start)).toEqual(start);
    const blocked = steered(start, "up");
    expect(after(50, blocked), "a wall is no first step").toEqual(blocked);
    expect(after(2, steered(start, "right"))).toMatchObject({ lizard: 10, scorpions: [12] });
  });

  it("sends a bitten lizard and the scorpion back, and waits for the next step", () => {
    const bitten = after(3, steered(startOfMaze(HALL), "right"));
    expect(bitten).toMatchObject({ lizard: 8, scorpions: [12], bites: 1, heading: null });
    expect(after(50, bitten)).toEqual(bitten);
  });

  it("sends only the scorpion home once the lizard has eaten a date", () => {
    const maze = { ...HALL, date: 9 };
    const fed = Array.from({ length: 4 }).reduce<Board>(
      before => tickOf(maze, before),
      steered(startOfMaze(maze), "right")
    );
    expect(fed).toMatchObject({ bites: 0, hasEaten: true, lizard: 12 });
  });
});

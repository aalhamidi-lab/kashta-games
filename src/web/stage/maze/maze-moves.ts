import type { MazeView } from "#game/index.ts";

export type Heading = "up" | "down" | "left" | "right";

const DELTA: Record<Heading, [number, number]> = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

export const sizeOf = ({ grid }: Pick<MazeView, "grid">) => grid.length;

export const isOpen = ({ grid }: Pick<MazeView, "grid">, cell: number) => {
  const size = grid.length;
  return grid[Math.floor(cell / size)]?.[cell % size] === ".";
};

// why: a wall, or the edge of the board, stops the step, and null says so.
export const stepFrom = (maze: Pick<MazeView, "grid">, cell: number, heading: Heading) => {
  const size = sizeOf(maze);
  const [down, across] = DELTA[heading];
  const row = Math.floor(cell / size) + down;
  const column = (cell % size) + across;
  const isOnBoard = Math.min(row, column) >= 0 && Math.max(row, column) < size;
  if (!isOnBoard) return null;
  const next = row * size + column;
  return isOpen(maze, next) ? next : null;
};

// what: every cell of the board with a name of its own and whether it is a wall.
export const cellsOf = ({ grid }: Pick<MazeView, "grid">) =>
  Array.from(grid.join(""), (cell, place) => ({ id: `cell-${place}`, isWall: cell === "#" }));

export const HEADINGS: readonly Heading[] = ["up", "down", "left", "right"];

const neighbours = (maze: Pick<MazeView, "grid">, cell: number) =>
  HEADINGS.map(heading => stepFrom(maze, cell, heading)).filter(next => next !== null);

// what: how many steps each open cell lies from one cell, walking around the walls.
export const distancesFrom = (maze: Pick<MazeView, "grid">, from: number) => {
  const far = new Map<number, number>([[from, 0]]);
  const queue = [from];
  for (let place = 0; place < queue.length; place += 1) {
    const cell = queue[place] ?? from;
    const steps = (far.get(cell) ?? 0) + 1;
    for (const next of neighbours(maze, cell)) {
      if (!far.has(next)) {
        far.set(next, steps);
        queue.push(next);
      }
    }
  }
  return far;
};

// why: a scorpion closes in on the lizard, and runs from it while the lizard has eaten a date.
export const scorpionStep = (maze: Pick<MazeView, "grid">, scorpion: number, target: number, isAfraid: boolean) => {
  const far = distancesFrom(maze, target);
  const options = neighbours(maze, scorpion);
  const sorted = [...options].sort((a, b) => (far.get(a) ?? 0) - (far.get(b) ?? 0));
  return (isAfraid ? sorted.at(-1) : sorted[0]) ?? scorpion;
};

export const headingOf = (dx: number, dy: number): Heading | null => {
  const least = 18;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < least) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
};

const KEYS: Record<string, Heading> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

export const headingForKey = (key: string): Heading | null => KEYS[key] ?? null;

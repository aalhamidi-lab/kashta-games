import { shuffle, type Random } from "#game/chance.ts";

export const MAZE_SIZE = 11;
// why: a maze with one way to everywhere leaves nowhere to run, so some walls come down to make loops.
const OPENED = 0.12;
const MORE_OPEN = 0.04;

const at = (row: number, column: number) => row * MAZE_SIZE + column;
const rowOf = (cell: number) => Math.floor(cell / MAZE_SIZE);
const columnOf = (cell: number) => cell % MAZE_SIZE;

const STEPS = [
  [0, 2],
  [2, 0],
  [0, -2],
  [-2, 0],
] as const;

const isInside = (row: number, column: number) =>
  row > 0 && column > 0 && row < MAZE_SIZE - 1 && column < MAZE_SIZE - 1;

// what: a maze carved from a full block of walls, one room at a time, then opened here and there.
const carve = (random: Random, opened: number) => {
  const open = new Set<number>([at(1, 1)]);
  const path = [at(1, 1)];
  while (path.length > 0) {
    const cell = path.at(-1) ?? 0;
    const next = shuffle(STEPS, random)
      .map(([down, across]) => [rowOf(cell) + down, columnOf(cell) + across, down / 2, across / 2] as const)
      .find(([row, column]) => isInside(row, column) && !open.has(at(row, column)));
    if (next === undefined) {
      path.pop();
    } else {
      const [row, column, down, across] = next;
      open.add(at(row - down, column - across));
      open.add(at(row, column));
      path.push(at(row, column));
    }
  }
  const walls = Array.from({ length: MAZE_SIZE * MAZE_SIZE }, (_, cell) => cell).filter(cell => {
    const row = rowOf(cell);
    const column = columnOf(cell);
    return isInside(row, column) && !open.has(cell) && (row % 2 === 1) !== (column % 2 === 1);
  });
  for (const wall of walls) if (random() < opened) open.add(wall);
  return Array.from({ length: MAZE_SIZE }, (_, row) =>
    Array.from({ length: MAZE_SIZE }, (__, column) => (open.has(at(row, column)) ? "." : "#")).join("")
  );
};

const CORNER = MAZE_SIZE - 2;
const MIDDLE = Math.floor(MAZE_SIZE / 2);

// why: the words sit far apart and far from the start, so reaching one is a choice and not an accident.
export const WORD_CELLS = [at(1, 1), at(1, CORNER), at(MIDDLE, 1), at(MIDDLE, CORNER)];
export const START = at(CORNER, MIDDLE);
export const SCORPIONS = [at(1, MIDDLE)];
export const DATE = at(CORNER, CORNER);

const isOpenAt = (grid: string[], cell: number) => grid[rowOf(cell)]?.[columnOf(cell)] === ".";

// what: every cell that the lizard can walk to without stepping on one of the words.
const walkFrom = (grid: string[], start: number) => {
  const reached = new Set([start]);
  for (const cell of reached) {
    if (WORD_CELLS.includes(cell)) continue;
    for (const step of [1, -1, MAZE_SIZE, -MAZE_SIZE]) if (isOpenAt(grid, cell + step)) reached.add(cell + step);
  }
  return reached;
};

// why: stepping on a word is the answer, so none of them may stand in the way of another.
export const isFair = (grid: string[]) => {
  const reached = walkFrom(grid, START);
  return WORD_CELLS.every(cell => reached.has(cell));
};

// why: each maze that is not fair is followed by a more open one, and one without inner walls always is.
export const carveMaze = (random: Random) => {
  for (let opened = OPENED; opened < 1; opened += MORE_OPEN) {
    const grid = carve(random, opened);
    if (isFair(grid)) return grid;
  }
  return carve(random, 1);
};

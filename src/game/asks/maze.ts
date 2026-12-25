import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle, type Random } from "#game/chance.ts";
import { FULL_POINTS, LATER_LINE_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, MazeAsk } from "#game/types.ts";

export const MAZE_SIZE = 11;
const MAZE_SECONDS = 45;
const OPTIONS = 4;
// why: a maze with one way to everywhere leaves nowhere to run, so some walls come down to make loops.
const OPENED = 0.12;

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
export const carveMaze = (random: Random) => {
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
  for (const wall of walls) if (random() < OPENED) open.add(wall);
  return Array.from({ length: MAZE_SIZE }, (_, row) =>
    Array.from({ length: MAZE_SIZE }, (__, column) => (open.has(at(row, column)) ? "." : "#")).join("")
  );
};

const CORNER = MAZE_SIZE - 2;
const MIDDLE = Math.floor(MAZE_SIZE / 2);

// why: the words sit far apart and far from the start, so reaching one is a choice and not an accident.
const WORD_CELLS = [at(1, 1), at(1, CORNER), at(MIDDLE, 1), at(MIDDLE, CORNER)];
const START = at(CORNER, MIDDLE % 2 === 1 ? MIDDLE : MIDDLE - 1);
const SCORPIONS = [at(1, MIDDLE % 2 === 1 ? MIDDLE : MIDDLE - 1), at(MIDDLE, MIDDLE % 2 === 1 ? MIDDLE : MIDDLE - 1)];
const DATE = at(CORNER, CORNER);

// why: who named the last saying right gets a date on the board, as the owner asked.
const fedBy = ({ stage }: Game) => {
  const before = stage?.kind === "round" ? stage.ask : null;
  return before?.kind === "maze" && before.isRevealed ? before.awards.map(({ person }) => person) : [];
};

export const newMaze = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.sayings, used: game.used.sayings, random });
  if (drawn === null) return null;

  const { start, end } = drawn.item;
  const others = shuffle([...new Set(bank.sayings.map(saying => saying.end).filter(other => other !== end))], random);
  const options = shuffle([end, ...others.slice(0, OPTIONS - 1)], random);
  return {
    used: { ...game.used, sayings: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "maze",
      id: newId(),
      category: "",
      text: start,
      options,
      right: options.indexOf(end),
      reference: `${start} ${end}`,
      picks: {},
      grid: carveMaze(random),
      start: START,
      words: shuffle(WORD_CELLS, random).slice(0, options.length),
      scorpions: SCORPIONS,
      date: DATE,
      fed: fedBy(game),
    },
    seconds: MAZE_SECONDS,
  };
};

export const mazeAwards = ({ picks, right }: MazeAsk): Award[] =>
  Object.entries(picks)
    .filter(([, { option }]) => option === right)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person], place) => ({ person, points: place === 0 ? FULL_POINTS : LATER_LINE_POINTS }));

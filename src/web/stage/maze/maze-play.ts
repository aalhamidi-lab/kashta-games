import type { MazeView } from "#game/index.ts";
import { scorpionStep, stepFrom, type Heading } from "#web/stage/maze/maze-moves.ts";

// why: the lizard takes three steps to one of the scorpion's, so whoever stops to think can still get away.
const SCORPION_EVERY = 3;
const AFRAID_TICKS = 36;
const SAFE_TICKS = 10;

export interface Board {
  lizard: number;
  heading: Heading | null;
  wanted: Heading | null;
  scorpions: number[];
  bites: number;
  afraid: number;
  safe: number;
  hasEaten: boolean;
  tick: number;
}

type Maze = Pick<MazeView, "grid" | "start" | "scorpions" | "date">;

export const startOfMaze = ({ start, scorpions }: Pick<Maze, "start" | "scorpions">): Board => ({
  lizard: start,
  heading: null,
  wanted: null,
  scorpions,
  bites: 0,
  afraid: 0,
  safe: 0,
  hasEaten: false,
  tick: 0,
});

export const steered = (board: Board, heading: Heading): Board => ({
  ...board,
  wanted: heading,
  heading: board.heading ?? heading,
});

const moveLizard = (maze: Maze, board: Board): Board => {
  const turned = board.wanted === null ? null : stepFrom(maze, board.lizard, board.wanted);
  if (turned !== null) return { ...board, lizard: turned, heading: board.wanted };
  const ahead = board.heading === null ? null : stepFrom(maze, board.lizard, board.heading);
  return ahead === null ? board : { ...board, lizard: ahead };
};

const eat = (maze: Maze, board: Board): Board =>
  maze.date !== null && !board.hasEaten && board.lizard === maze.date
    ? { ...board, hasEaten: true, afraid: AFRAID_TICKS }
    : board;

const moveScorpions = (maze: Maze, board: Board): Board =>
  board.tick % SCORPION_EVERY === 0
    ? { ...board, scorpions: board.scorpions.map(one => scorpionStep(maze, one, board.lizard, board.afraid > 0)) }
    : board;

// what: a bite costs only the way back, and a lizard that has eaten a date sends the scorpion home instead.
const meet = (maze: Maze, board: Board): Board => {
  const isHit = board.scorpions.includes(board.lizard);
  if (!isHit || board.safe > 0) return board;
  if (board.afraid > 0) return { ...board, scorpions: maze.scorpions };
  const { bites, hasEaten } = board;
  return { ...startOfMaze(maze), bites: bites + 1, hasEaten, safe: SAFE_TICKS };
};

// why: nothing moves until the lizard does, so there is time to read the saying and to look at the way.
export const tickOf = (maze: Maze, board: Board): Board => {
  const stepped = moveLizard(maze, board);
  if (board.tick === 0 && stepped.lizard === board.lizard) return board;
  const moved = eat(maze, { ...stepped, tick: board.tick + 1 });
  const met = meet(maze, moveScorpions(maze, meet(maze, moved)));
  return { ...met, afraid: Math.max(0, met.afraid - 1), safe: Math.max(0, met.safe - 1) };
};

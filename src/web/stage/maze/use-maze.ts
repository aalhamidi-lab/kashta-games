import { useEffect, useRef, useState } from "react";

import type { MazeView } from "#game/index.ts";
import { usePick } from "#web/stage/choice/use-pick.ts";
import { scorpionStep, stepFrom, type Heading } from "#web/stage/maze/maze-moves.ts";

const TICK_MS = 170;
// why: the lizard is a little faster than the scorpions, so running away is a matter of skill.
const SCORPION_EVERY = 2;
const AFRAID_TICKS = 36;
const SAFE_TICKS = 8;
export const LIVES = 3;

interface Board {
  lizard: number;
  heading: Heading | null;
  wanted: Heading | null;
  scorpions: number[];
  lives: number;
  afraid: number;
  safe: number;
  hasEaten: boolean;
  tick: number;
}

const startOf = ({ start, scorpions }: MazeView): Board => ({
  lizard: start,
  heading: null,
  wanted: null,
  scorpions,
  lives: LIVES,
  afraid: 0,
  safe: 0,
  hasEaten: false,
  tick: 0,
});

const moveLizard = (maze: MazeView, board: Board): Board => {
  const turned = board.wanted === null ? null : stepFrom(maze, board.lizard, board.wanted);
  if (turned !== null) return { ...board, lizard: turned, heading: board.wanted };
  const ahead = board.heading === null ? null : stepFrom(maze, board.lizard, board.heading);
  return ahead === null ? board : { ...board, lizard: ahead };
};

const eat = (maze: MazeView, board: Board): Board =>
  maze.date !== null && !board.hasEaten && board.lizard === maze.date
    ? { ...board, hasEaten: true, afraid: AFRAID_TICKS }
    : board;

const moveScorpions = (maze: MazeView, board: Board): Board =>
  board.tick % SCORPION_EVERY === 0
    ? { ...board, scorpions: board.scorpions.map(one => scorpionStep(maze, one, board.lizard, board.afraid > 0)) }
    : board;

// what: a scorpion that touches the lizard costs a life, unless the lizard has eaten a date and sends it home.
const meet = (maze: MazeView, board: Board): Board => {
  const hit = board.scorpions.findIndex(one => one === board.lizard);
  if (hit === -1 || board.safe > 0) return board;
  if (board.afraid > 0) {
    return {
      ...board,
      scorpions: board.scorpions.map((one, place) => (place === hit ? (maze.scorpions[place] ?? one) : one)),
    };
  }
  return { ...board, lives: board.lives - 1, lizard: maze.start, heading: null, wanted: null, safe: SAFE_TICKS };
};

const tickOf = (maze: MazeView, board: Board): Board => {
  const moved = eat(maze, moveLizard(maze, { ...board, tick: board.tick + 1 }));
  const met = meet(maze, moveScorpions(maze, meet(maze, moved)));
  return { ...met, afraid: Math.max(0, met.afraid - 1), safe: Math.max(0, met.safe - 1) };
};

export const useMaze = (maze: MazeView, isPlaying: boolean) => {
  const { picked, pick } = usePick(maze);
  const [board, setBoard] = useState(() => startOf(maze));
  const isRunning = isPlaying && picked === null && board.lives > 0 && !maze.isRevealed && !maze.isClosing;
  const latest = useRef({ board, maze, pick });
  useEffect(() => {
    latest.current = { board, maze, pick };
  });

  // why: reaching a word is the answer, so the step that lands on one sends it at once.
  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = window.setInterval(() => {
      const { board: before, maze: now, pick: choose } = latest.current;
      const next = tickOf(now, before);
      latest.current = { ...latest.current, board: next };
      setBoard(next);
      const reached = now.words.indexOf(next.lizard);
      if (reached !== -1) void choose(reached);
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const steer = (heading: Heading) =>
    setBoard(before => ({ ...before, wanted: heading, heading: before.heading ?? heading }));
  return { board, picked, isRunning, steer };
};

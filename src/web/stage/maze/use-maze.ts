import { useEffect, useRef, useState } from "react";

import type { MazeView } from "#game/index.ts";
import { usePick } from "#web/stage/choice/use-pick.ts";
import type { Heading } from "#web/stage/maze/maze-moves.ts";
import { startOfMaze, steered, tickOf } from "#web/stage/maze/maze-play.ts";
import { useMe } from "#web/table/use-table.ts";

const TICK_MS = 210;

export const useMaze = (maze: MazeView, isPlaying: boolean) => {
  const me = useMe();
  const { picked: sent, pick } = usePick(maze);
  // why: on one phone nobody answers for themselves, so the word is only shown to those around it.
  const [reached, setReached] = useState<number | null>(null);
  const [board, setBoard] = useState(() => startOfMaze(maze));
  const picked = me === null ? reached : sent;
  const isRunning = isPlaying && picked === null && !maze.isRevealed && !maze.isClosing;
  const choose = me === null ? setReached : pick;
  const latest = useRef({ board, maze, choose });
  useEffect(() => {
    latest.current = { board, maze, choose };
  });

  // why: reaching a word is the answer, so the step that lands on one sends it at once.
  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = window.setInterval(() => {
      const { board: before, maze: now, choose: send } = latest.current;
      const next = tickOf(now, before);
      latest.current = { ...latest.current, board: next };
      setBoard(next);
      const word = now.words.indexOf(next.lizard);
      if (word !== -1) void send(word);
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  // why: a step that comes before the page is drawn again would forget which way the finger went.
  const steer = (heading: Heading) => {
    const next = steered(latest.current.board, heading);
    latest.current = { ...latest.current, board: next };
    setBoard(next);
  };
  return { board, picked, isRunning, steer };
};

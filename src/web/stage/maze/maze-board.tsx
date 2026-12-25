import type { PointerEvent } from "react";
import { useRef } from "react";

import type { MazeView } from "#game/index.ts";
import { OPTION_LETTERS } from "#web/copy/arabic.ts";
import { OPTION_COLORS } from "#web/stage/choice/option-look.ts";
import { cellsOf, headingOf, sizeOf, type Heading } from "#web/stage/maze/maze-moves.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/maze/maze-board.module.css";

interface MazeBoardProps {
  maze: MazeView;
  lizard: number;
  scorpions: number[];
  isAfraid: boolean;
  hasEaten: boolean;
  onSteer?: (heading: Heading) => void;
}

const placeOf = (cell: number, size: number) => ({
  "--row": Math.floor(cell / size),
  "--column": cell % size,
});

// what: the sand maze, with the words to reach, the date, the scorpions and the lizard on top of it.
export const MazeBoard = ({ maze, lizard, scorpions, isAfraid, hasEaten, onSteer }: MazeBoardProps) => {
  const size = sizeOf(maze);
  const from = useRef<{ x: number; y: number } | null>(null);
  const press = ({ clientX, clientY, currentTarget, pointerId }: PointerEvent) => {
    // why: a finger may leave the board on its way and still leads the lizard.
    currentTarget.setPointerCapture(pointerId);
    from.current = { x: clientX, y: clientY };
  };
  // why: the lizard turns as soon as the finger does, and one finger can lead it all the way without lifting.
  const drag = ({ clientX, clientY }: PointerEvent) => {
    const start = from.current;
    const heading = start === null ? null : headingOf(clientX - start.x, clientY - start.y);
    if (heading === null) return;
    from.current = { x: clientX, y: clientY };
    onSteer?.(heading);
  };
  const lift = () => {
    from.current = null;
  };
  return (
    <div
      className={styles.board}
      style={{ "--size": size }}
      onPointerDown={press}
      onPointerMove={drag}
      onPointerUp={lift}
      onPointerCancel={lift}
      role="img"
      aria-label="المتاهة"
    >
      {cellsOf(maze).map(({ id, isWall }) => (
        <span key={id} className={cx(styles.cell, isWall && styles.wall)} />
      ))}
      {maze.words.map((cell, place) => (
        <span
          key={cell}
          className={cx(styles.sprite, styles.word, maze.right === place && styles.right)}
          style={{ ...placeOf(cell, size), "--badge": OPTION_COLORS[place] }}
        >
          {OPTION_LETTERS[place]}
        </span>
      ))}
      {maze.date !== null && !hasEaten && (
        <span className={styles.sprite} style={placeOf(maze.date, size)}>
          <Art name="maze-date" className={styles.art} />
        </span>
      )}
      {scorpions.map((cell, place) => (
        <span
          // oxlint-disable-next-line react/no-array-index-key -- why: a scorpion is known by its place in the list.
          key={place}
          className={cx(styles.sprite, styles.moving, isAfraid && styles.afraid)}
          style={placeOf(cell, size)}
        >
          <Art name="maze-scorpion" className={styles.art} />
        </span>
      ))}
      <span className={cx(styles.sprite, styles.moving, styles.lizard)} style={placeOf(lizard, size)}>
        <Art name="maze-lizard" className={styles.art} />
      </span>
    </div>
  );
};

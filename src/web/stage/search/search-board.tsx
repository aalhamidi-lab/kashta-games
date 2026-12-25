import type { MouseEventHandler, PointerEventHandler } from "react";

import type { SearchView } from "#game/index.ts";
import { wordColor } from "#web/stage/search/word-color.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/search/search-board.module.css";

interface Hands extends Record<
  "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel",
  PointerEventHandler
> {
  onClick: MouseEventHandler;
}

interface SearchBoardProps {
  ask: SearchView;
  kept?: ReadonlyMap<number, number[]>;
  line?: number[];
  // what: the last line that was drawn along no word, with a number of its own.
  miss?: { no: number; cells: number[] } | null;
  hands?: Hands;
}

const NONE: ReadonlyMap<number, number[]> = new Map();

const strokeOf = (cells: number[], size: number) => {
  const [from = 0] = cells;
  const to = cells[cells.length - 1] ?? from;
  // why: a drawing counts from the left, and the letters from the right.
  const across = (cell: number) => size - (cell % size) - 0.5;
  const down = (cell: number) => Math.floor(cell / size) + 0.5;
  return { x1: across(from), y1: down(from), x2: across(to), y2: down(to) };
};

// what: the square of letters, with a stroke over every word that is found, and over the others once it is over.
export const SearchBoard = ({ ask, kept = NONE, line = [], miss = null, hands }: SearchBoardProps) => {
  const { size, letters, words, spots, mine, isRevealed, canPlay, player } = ask;
  const isSomeones = canPlay || player !== null;
  const strokes = words.flatMap((word, place) => {
    const isFound = mine.includes(place) || kept.has(place);
    const cells = spots[place] ?? kept.get(place);
    return cells === undefined ? [] : [{ word, cells, place, isMissed: isRevealed && isSomeones && !isFound }];
  });
  return (
    <div className={styles.board} style={{ "--size": size }} role="img" aria-label="شبكة الحروف" {...hands}>
      <svg viewBox={`0 0 ${size} ${size}`} className={styles.strokes} aria-hidden="true">
        {strokes.map(({ word, cells, place, isMissed }) => (
          <line
            key={word}
            {...strokeOf(cells, size)}
            stroke={wordColor(place)}
            className={cx(styles.stroke, isMissed && styles.missed)}
          />
        ))}
        {miss !== null && (
          <line key={miss.no} {...strokeOf(miss.cells, size)} className={cx(styles.stroke, styles.wrong)} />
        )}
        {line.length > 0 && <line {...strokeOf(line, size)} className={cx(styles.stroke, styles.drawn)} />}
      </svg>
      {letters.map((letter, cell) => (
        // oxlint-disable-next-line react/no-array-index-key -- why: a letter is known by its place in the square.
        <span key={cell} className={styles.letter}>
          {letter}
        </span>
      ))}
    </div>
  );
};

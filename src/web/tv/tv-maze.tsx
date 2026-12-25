import type { MazeView } from "#game/index.ts";
import { OPTION_LETTERS } from "#web/copy/arabic.ts";
import { OPTION_COLORS } from "#web/stage/choice/option-look.ts";
import { MazeBoard } from "#web/stage/maze/maze-board.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-maze.module.css";

// why: everyone runs the maze on a phone of their own, so the screen shows the way and nobody on it.
export const TvMaze = ({ ask }: { ask: MazeView }) => (
  <div className={styles.maze}>
    <div className={styles.saying}>
      <h2 className={styles.text}>{ask.isRevealed ? ask.reference : `${ask.text} …`}</h2>
      <ol className={styles.words} aria-label="الخيارات">
        {ask.options.map((option, place) => (
          <li
            key={option}
            className={cx(styles.word, ask.right === place && styles.right)}
            style={{ "--badge": OPTION_COLORS[place] }}
          >
            <span className={styles.letter}>{OPTION_LETTERS[place]}</span>
            {option}
          </li>
        ))}
      </ol>
    </div>
    <MazeBoard maze={ask} lizard={ask.start} scorpions={ask.scorpions} isAfraid={false} hasEaten />
  </div>
);

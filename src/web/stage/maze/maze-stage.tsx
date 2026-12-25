import type { MazeView } from "#game/index.ts";
import { OPTION_LETTERS } from "#web/copy/arabic.ts";
import { OPTION_COLORS } from "#web/stage/choice/option-look.ts";
import { MazeBoard } from "#web/stage/maze/maze-board.tsx";
import { MazePad } from "#web/stage/maze/maze-pad.tsx";
import { useMaze } from "#web/stage/maze/use-maze.ts";
import { useMe, useTable } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/maze/maze-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = (ask: MazeView, picked: number | null, bites: number, isSeated: boolean) => {
  if (ask.isClosing) return "";
  if (picked !== null) return `وصلت «${ask.options[picked] ?? ""}»${isSeated ? "، ننتظر الباقين" : ""}`;
  return bites > 0 ? "قرصك العقرب! ارجع من البداية" : "اسحب بإصبعك على المتاهة";
};

export const MazeStage = ({ ask }: { ask: MazeView }) => {
  const me = useMe();
  const { isSolo } = useTable();
  const isPlaying = me !== null || isSolo;
  const { board, picked, isRunning, steer } = useMaze(ask, isPlaying);
  return (
    <>
      <div className={cx(stage.card, ask.isRevealed && stage.answer)} data-answer={ask.isRevealed ? "" : undefined}>
        <p className={styles.saying}>{ask.isRevealed ? ask.reference : `${ask.text} …`}</p>
      </div>
      <ul className={cx(styles.words, ask.isRevealed && stage.beforeAnswer)}>
        {ask.options.map((option, place) => (
          <li
            key={option}
            className={cx(styles.choice, ask.right === place && styles.correct, picked === place && styles.mine)}
            style={{ "--badge": OPTION_COLORS[place] }}
          >
            <span className={styles.letter}>{OPTION_LETTERS[place]}</span>
            {option}
          </li>
        ))}
      </ul>
      <div className={stage.played}>
        <MazeBoard
          maze={ask}
          lizard={board.lizard}
          scorpions={board.scorpions}
          isAfraid={board.afraid > 0}
          hasEaten={board.hasEaten}
          onSteer={steer}
        />
      </div>
      {isRunning && <MazePad onSteer={steer} />}
      {isPlaying && !ask.isRevealed && (
        <p className={stage.status}>{statusOf(ask, picked, board.bites, me !== null)}</p>
      )}
    </>
  );
};

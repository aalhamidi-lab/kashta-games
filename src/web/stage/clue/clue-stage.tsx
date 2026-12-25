import type { ClueView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
import { Option } from "#web/stage/choice/option.tsx";
import { usePick } from "#web/stage/choice/use-pick.ts";
import { useMe } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import choice from "#web/stage/choice/choice-stage.module.css";
import styles from "#web/stage/clue/clue-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = ({ isRevealed, isClosing, worth }: ClueView, picked: number | null, isPlaying: boolean) => {
  if (isRevealed || isClosing || !isPlaying) return "";
  return picked === null ? `اختر النبي، عليه الحين ${counted(worth, POINTS)}` : "وصل جوابك، ننتظر الباقين";
};

// what: the clues that are out, newest at the bottom, with the options under them as in the quiz.
export const ClueStage = ({ ask }: { ask: ClueView }) => {
  const me = useMe();
  const { picked, pick } = usePick(ask);
  const { clues, total, options, isRevealed, isClosing, reference } = ask;
  const isOpen = me !== null && picked === null && !isRevealed && !isClosing;
  return (
    <>
      <div className={cx(stage.card, styles.card)}>
        <p className={styles.count}>{`التلميح ${arabicNumber(clues.length)} من ${arabicNumber(total)}`}</p>
        <ol className={styles.clues} aria-label="التلميحات">
          {clues.map((clue, place) => (
            <li key={clue} className={cx(styles.clue, place === clues.length - 1 && styles.newest)}>
              {clue}
            </li>
          ))}
        </ol>
        {reference !== "" && <p className={styles.reference}>{reference}</p>}
      </div>
      <div className={cx(choice.options, choice.many)} role="group" aria-label="الخيارات">
        {options.map((option, place) => (
          <Option
            key={option}
            ask={ask}
            place={place}
            isVerse={false}
            picked={picked}
            isOpen={isOpen}
            onPick={() => void pick(place)}
          />
        ))}
      </div>
      {!isRevealed && <p className={stage.status}>{statusOf(ask, picked, me !== null)}</p>}
    </>
  );
};

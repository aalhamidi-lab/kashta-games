import type { WordView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
import { Cells } from "#web/stage/word/cells.tsx";
import { GuessForm } from "#web/stage/word/guess-form.tsx";
import { useMe } from "#web/table/use-table.ts";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/word/word-stage.module.css";

const statusOf = ({ isRevealed, isMineRight, triesLeft }: WordView) => {
  if (isRevealed) return "";
  if (isMineRight) return "صح عليك! نشوف مين أول";
  return triesLeft === 0 ? "خلصت محاولاتك في هذي الكلمة" : "";
};

export const WordStage = ({ ask }: { ask: WordView }) => {
  const me = useMe();
  const { hint, cells, worth, triesLeft, isRevealed, isClosing, isMineRight } = ask;
  const canGuess = me !== null && !isRevealed && !isClosing && !isMineRight && triesLeft > 0;
  return (
    <div className={styles.word}>
      <div className={stage.card}>
        <p className={styles.label}>التلميح</p>
        <h2 className={styles.hint}>{hint}</h2>
      </div>
      <div data-answer={isRevealed ? "" : undefined} className={stage.answer}>
        <Cells cells={cells} />
      </div>
      {!isRevealed && (
        <p className={styles.worth}>
          <span>{`الحين تسوى ${counted(worth, POINTS)}`}</span>
          {me !== null && <span>{`محاولاتك: ${arabicNumber(triesLeft)}`}</span>}
        </p>
      )}
      {canGuess && <GuessForm ask={ask} />}
      <p className={stage.status}>{me === null ? "" : statusOf(ask)}</p>
    </div>
  );
};

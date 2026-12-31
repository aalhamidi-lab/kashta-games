import type { RecallView } from "#game/index.ts";
import { RecallLooking } from "#web/stage/recall/recall-looking.tsx";
import { RecallPicking } from "#web/stage/recall/recall-picking.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/recall/recall-stage.module.css";

// what: sixteen pictures stand in four rows, and need every bit of height on a small phone.
const THREE_ROWS = 12;

export const RecallStage = ({ ask }: { ask: RecallView }) => (
  <div
    className={cx(styles.recall, ask.step !== "looking" && ask.options.length > THREE_ROWS && styles.packed)}
    data-answer={ask.isRevealed ? "" : undefined}
  >
    <p className={styles.topic}>{ask.topic}</p>
    {ask.step === "looking" ? <RecallLooking ask={ask} /> : <RecallPicking ask={ask} />}
  </div>
);

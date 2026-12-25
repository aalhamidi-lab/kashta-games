import type { RecallView } from "#game/index.ts";
import { RecallLooking } from "#web/stage/recall/recall-looking.tsx";
import { RecallPicking } from "#web/stage/recall/recall-picking.tsx";

import styles from "#web/stage/recall/recall-stage.module.css";

export const RecallStage = ({ ask }: { ask: RecallView }) => (
  <div className={styles.recall} data-answer={ask.isRevealed ? "" : undefined}>
    <p className={styles.topic}>{ask.topic}</p>
    {ask.step === "looking" ? <RecallLooking ask={ask} /> : <RecallPicking ask={ask} />}
  </div>
);

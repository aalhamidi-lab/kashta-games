import type { WordView } from "#game/index.ts";
import { counted, POINTS } from "#web/copy/arabic.ts";
import { Cells } from "#web/stage/word/cells.tsx";

import styles from "#web/tv/tv-round.module.css";

export const TvWord = ({ ask: { hint, cells, worth, isRevealed } }: { ask: WordView }) => (
  <>
    <div className={styles.card}>
      <p className={styles.category}>التلميح</p>
      <h2 className={styles.question}>{hint}</h2>
    </div>
    <Cells cells={cells} />
    <p className={styles.worth}>{isRevealed ? "" : `الحين تسوى ${counted(worth, POINTS)}`}</p>
  </>
);

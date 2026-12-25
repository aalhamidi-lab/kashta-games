import type { HuntView } from "#game/index.ts";
import { scoreText } from "#web/copy/arabic.ts";

import styles from "#web/stage/hunt/goal.module.css";

export const MyScore = ({ ask: { points } }: { ask: HuntView }) => (
  <p className={styles.score}>
    <span className={styles.label}>نقاطك</span>
    <span key={points} className={styles.points}>
      {scoreText(points)}
    </span>
  </p>
);

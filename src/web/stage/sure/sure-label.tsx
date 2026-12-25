import type { SurePoints } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SURE_WORD } from "#web/copy/sure-words.ts";

import styles from "#web/stage/sure/sure-label.module.css";

export const SureLabel = ({ points }: { points: SurePoints }) => (
  <span className={styles.label}>
    <span className={styles.number}>{arabicNumber(points)}</span>
    <span className={styles.word}>{SURE_WORD[points]}</span>
  </span>
);

import { signed } from "#web/stage/awards.ts";

import styles from "#web/stage/results/score-label.module.css";

export const GainMark = ({ gain, held }: { gain: number; held: number }) => {
  if (held > 0) return <span className={styles.held}>{signed(held)}</span>;
  return gain > 0 ? <span className={styles.gain}>{signed(gain)}</span> : null;
};

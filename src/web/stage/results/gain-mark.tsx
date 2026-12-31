import { signed } from "#web/stage/awards.ts";

import styles from "#web/stage/results/score-label.module.css";

interface GainMarkProps {
  gain: number;
  held: number;
  // why: what waits for another segment is not what this one gave, and has a line of its own under the names.
  isCounted: boolean;
}

export const GainMark = ({ gain, held, isCounted }: GainMarkProps) => {
  if (held > 0 && !isCounted) return <span className={styles.held}>{signed(held)}</span>;
  return gain > 0 ? <span className={styles.gain}>{signed(gain)}</span> : null;
};

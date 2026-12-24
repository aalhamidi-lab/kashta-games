import { POP_POINTS } from "#game/index.ts";
import { signed } from "#web/stage/awards.ts";
import type { Outcome } from "#web/stage/balloons/use-pops.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/balloons/burst.module.css";

export const Burst = ({ outcome }: { outcome: Outcome }) => (
  <span className={cx(styles.burst, styles[outcome])}>
    <Art name="badge" className={styles.star} />
    {outcome !== "popped" && (
      <span className={styles.points}>{signed(outcome === "right" ? POP_POINTS : -POP_POINTS)}</span>
    )}
  </span>
);

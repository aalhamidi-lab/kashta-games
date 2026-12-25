import type { ReactNode } from "react";

import { HIT_POINTS } from "#game/index.ts";
import { signed } from "#web/stage/awards.ts";
import type { Outcome } from "#web/stage/hunt/use-hits.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/hunt/burst.module.css";

const CHANGE: Record<Outcome, ReactNode> = {
  hit: null,
  right: signed(HIT_POINTS),
  wrong: signed(-HIT_POINTS),
  free: <Icon name="close" />,
};

export const Burst = ({ outcome }: { outcome: Outcome }) => (
  <span className={cx(styles.burst, styles[outcome])}>
    <Art name="badge" className={styles.star} />
    {CHANGE[outcome] !== null && <span className={styles.points}>{CHANGE[outcome]}</span>}
  </span>
);

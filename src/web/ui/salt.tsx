import { useShareLeft } from "#web/table/use-clock.ts";

import styles from "#web/ui/salt-timer.module.css";

interface SaltProps {
  startsAt: number;
  endsAt: number;
}

// why: it is drawn from the clock at every step, so a phone that slept wakes with the right amount left.
export const Salt = ({ startsAt, endsAt }: SaltProps) => (
  <div className={styles.salt} style={{ transform: `scaleX(${useShareLeft(startsAt, endsAt)})` }} />
);

import { arabicNumber } from "#web/copy/arabic.ts";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { useTable } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/salt-timer.module.css";

const HURRY_SECONDS = 5;

interface SaltTimerProps {
  startsAt: number;
  endsAt: number;
  label?: string;
}

// what: salt running out of a tube. With a label it is a calm wait for that thing, and nobody is hurried.
export const SaltTimer = ({ startsAt, endsAt, label }: SaltTimerProps) => {
  const { now } = useTable();
  const seconds = useSecondsLeft(endsAt);
  // why: the browser runs the tube by itself from where it should be now, so it stays smooth on a slow phone.
  const animation = { animationDuration: `${endsAt - startsAt}ms`, animationDelay: `${startsAt - now()}ms` };
  return (
    <div role="timer" className={cx(styles.timer, label === undefined && seconds <= HURRY_SECONDS && styles.hurry)}>
      {label !== undefined && <span className={styles.label}>{label}</span>}
      <div className={styles.tube}>
        <div key={endsAt} className={styles.salt} style={animation} />
      </div>
      <span className={styles.count}>{arabicNumber(seconds)}</span>
    </div>
  );
};

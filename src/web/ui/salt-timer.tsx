import { arabicNumber } from "#web/copy/arabic.ts";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { cx } from "#web/ui/cx.ts";
import { Salt } from "#web/ui/salt.tsx";

import styles from "#web/ui/salt-timer.module.css";

const HURRY_SECONDS = 5;

interface SaltTimerProps {
  startsAt: number;
  endsAt: number;
  label?: string;
}

// what: salt running out of a tube. With a label it is a calm wait for that thing, and nobody is hurried.
export const SaltTimer = ({ startsAt, endsAt, label }: SaltTimerProps) => {
  // why: a clock that has not started yet shows all of its time, and never more than that.
  const seconds = Math.min(useSecondsLeft(endsAt), Math.ceil((endsAt - startsAt) / 1000));
  return (
    <div role="timer" className={cx(styles.timer, label === undefined && seconds <= HURRY_SECONDS && styles.hurry)}>
      {label !== undefined && <span className={styles.label}>{label}</span>}
      <div className={styles.tube}>
        <Salt startsAt={startsAt} endsAt={endsAt} />
      </div>
      <span className={styles.count}>{arabicNumber(seconds)}</span>
    </div>
  );
};

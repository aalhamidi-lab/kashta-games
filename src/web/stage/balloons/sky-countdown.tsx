import type { BalloonsView, RoundView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SkyPlayer } from "#web/stage/balloons/sky-player.tsx";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/countdown.module.css";

interface SkyCountdownProps {
  round: RoundView;
  ask: BalloonsView;
}

// why: the topic shows before the first balloon, so everyone knows what to pop when it comes up.
export const SkyCountdown = ({ round: { no, total }, ask }: SkyCountdownProps) => {
  const seconds = useSecondsLeft(ask.opensAt);
  const isTurn = ask.player !== null;
  return (
    <div className={cx(styles.box, styles.sky)}>
      {isTurn && <SkyPlayer ask={ask} />}
      <p key={seconds} className={cx(styles.number, isTurn && styles.small)}>
        <Art name="badge" />
        <span>{arabicNumber(Math.max(1, seconds))}</span>
      </p>
      <div className={cx(isTurn && styles.wide)}>
        <p className={styles.hint}>فقّع</p>
        <h1 className={styles.label}>{ask.topic}</h1>
      </div>
      <p className={cx(styles.hint, styles.wide)}>{`${arabicNumber(no)} من ${arabicNumber(total)}`}</p>
    </div>
  );
};

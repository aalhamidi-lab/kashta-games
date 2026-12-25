import type { BalloonsView, GlobeView, RoundView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { turnCall } from "#web/stage/turn/turn-call.ts";
import { TurnPlayer } from "#web/stage/turn/turn-player.tsx";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/countdown.module.css";

interface TurnCountdownProps {
  round: RoundView;
  ask: BalloonsView | GlobeView;
}

// why: a topic shows before its first balloon, but a country has to wait until the phone is in the right hands.
export const TurnCountdown = ({ round: { no, total }, ask }: TurnCountdownProps) => {
  const seconds = useSecondsLeft(ask.opensAt);
  const isTurn = turnCall(ask, useView()) !== null;
  return (
    <div className={cx(styles.box, styles.turn)}>
      {isTurn && <TurnPlayer ask={ask} />}
      <p key={seconds} className={cx(styles.number, isTurn && styles.small)}>
        <Art name="badge" />
        <span>{arabicNumber(Math.max(1, seconds))}</span>
      </p>
      {ask.kind === "balloons" && (
        <div className={cx(isTurn && styles.wide)}>
          <p className={styles.hint}>فقّع</p>
          <h1 className={styles.label}>{ask.topic}</h1>
        </div>
      )}
      <p className={cx(styles.hint, styles.wide)}>{`${arabicNumber(no)} من ${arabicNumber(total)}`}</p>
    </div>
  );
};

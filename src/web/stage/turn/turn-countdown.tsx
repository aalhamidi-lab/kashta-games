import type { GlobeView, HuntView, RoundView, SearchView, SureView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { startOf } from "#web/stage/start-of.ts";
import { PhoneReturn } from "#web/stage/turn/phone-return.tsx";
import { isComingBack, turnCall } from "#web/stage/turn/turn-call.ts";
import { TurnGoal } from "#web/stage/turn/turn-goal.tsx";
import { TurnPlayer } from "#web/stage/turn/turn-player.tsx";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/countdown.module.css";

interface TurnCountdownProps {
  round: RoundView;
  ask: HuntView | GlobeView | SearchView | SureView;
}

// why: what to hit shows before it comes up, but a question has to wait until the phone is in the right hands.
export const TurnCountdown = ({ round, ask }: TurnCountdownProps) => {
  const { no, total } = round;
  const seconds = useSecondsLeft(startOf(ask));
  const view = useView();
  const isReturned = isComingBack(round, view);
  const isTurn = isReturned || turnCall(ask, view) !== null;
  return (
    <div className={cx(styles.box, styles.turn)}>
      {isReturned ? <PhoneReturn /> : <TurnPlayer ask={ask} />}
      <p key={seconds} className={cx(styles.number, isTurn && styles.small)}>
        <Art name="badge" />
        <span>{arabicNumber(Math.max(1, seconds))}</span>
      </p>
      {isHuntView(ask) && (
        <div className={cx(isTurn && styles.wide)}>
          <TurnGoal ask={ask} />
        </div>
      )}
      <p className={cx(styles.hint, styles.wide)}>{`${arabicNumber(no)} من ${arabicNumber(total)}`}</p>
    </div>
  );
};

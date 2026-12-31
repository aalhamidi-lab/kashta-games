import type { RoundView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { scoringFor } from "#web/copy/points.ts";
import { ROUND_ITEM } from "#web/copy/segments.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { startOf } from "#web/stage/start-of.ts";
import { isComingBack, turnCall } from "#web/stage/turn/turn-call.ts";
import { TurnCountdown } from "#web/stage/turn/turn-countdown.tsx";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { PointRules } from "#web/ui/point-rules.tsx";

import styles from "#web/stage/countdown.module.css";

const itemName = ({ segment }: RoundView) => ROUND_ITEM[segment].many;

export const Countdown = ({ round }: { round: RoundView }) => {
  const { no, total, ask, segment } = round;
  const { isSolo } = useTable();
  const seconds = useSecondsLeft(startOf(ask));
  const view = useView();
  const isFirst = no === 1;
  if (isHuntView(ask) || ("player" in ask && (isComingBack(round, view) || turnCall(ask, view) !== null))) {
    return <TurnCountdown round={round} ask={ask} />;
  }
  return (
    <div className={styles.box}>
      {isFirst || seconds > 1 ? (
        <>
          <p className={styles.hint}>{isFirst ? "استعدوا" : "جاهزين؟"}</p>
          <p key={seconds} className={styles.number}>
            <Art name="badge" />
            <span>{arabicNumber(Math.max(1, seconds))}</span>
          </p>
        </>
      ) : (
        <p className={styles.label}>{`${itemName(round)} ${arabicNumber(no)}`}</p>
      )}
      <p className={styles.hint}>{`${arabicNumber(no)} من ${arabicNumber(total)}`}</p>
      {isFirst && <PointRules rules={scoringFor(segment, view, isSolo).rules} className={styles.points} />}
    </div>
  );
};

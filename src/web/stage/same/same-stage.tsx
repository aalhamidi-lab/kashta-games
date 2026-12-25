import type { RoundView, SameView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { RoundClock } from "#web/stage/round-clock.tsx";
import { isByHand } from "#web/stage/same/by-hand.ts";
import { SameButtons } from "#web/stage/same/same-buttons.tsx";
import { SameCrowd } from "#web/stage/same/same-crowd.tsx";
import { sameStatus } from "#web/stage/same/same-words.ts";
import { useSame } from "#web/stage/same/use-same.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/same/same-stage.module.css";
import stage from "#web/stage/stage.module.css";

interface SameStageProps {
  round: RoundView;
  ask: SameView;
}

export const SameStage = ({ round, ask }: SameStageProps) => {
  const { isSolo } = useTable();
  const { people, me, isHost } = useView();
  const { isMe, say, raise } = useSame(ask);
  const isPlaying = me !== null && !isSolo;
  const here = people.filter(({ isGone }) => !isGone);
  const hasGuests = isHost && here.some(isByHand);
  const hint = here.every(isByHand) ? "اللي يرفع يده، اضغط اسمه" : "اللي يرفع يده بدون جوال، اضغط اسمه";
  return (
    <section className={cx(stage.round, isHost && stage.hosted)}>
      <header className={stage.head}>
        <Art name="segment-same" className={stage.art} />
        <h1 className={stage.name}>{SEGMENT_NAME.same}</h1>
        <span className={stage.count}>{`${arabicNumber(round.no)} من ${arabicNumber(round.total)}`}</span>
      </header>
      <RoundClock round={round} />
      <div className={styles.both}>
        <div className={styles.says}>
          <div className={stage.card}>
            <h2 className={styles.text}>{ask.text}</h2>
          </div>
          {isPlaying && <SameButtons ask={ask} isMe={isMe} onSay={isSame => void say(isSame)} />}
        </div>
        <div className={styles.crowd}>
          <p role="status" className={styles.status}>
            {sameStatus(ask, { isMe, isPlaying }, people)}
          </p>
          {hasGuests && <p className={styles.hint}>{hint}</p>}
          <SameCrowd ask={ask} onRaise={raise} />
        </div>
      </div>
    </section>
  );
};

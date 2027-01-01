import type { RoundView, SameView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { RoundClock } from "#web/stage/round-clock.tsx";
import { isByHand } from "#web/stage/same/by-hand.ts";
import { SameButtons } from "#web/stage/same/same-buttons.tsx";
import { SameCrowd } from "#web/stage/same/same-crowd.tsx";
import { sameStatus } from "#web/stage/same/same-words.ts";
import { useSame } from "#web/stage/same/use-same.ts";
import { StageName } from "#web/stage/stage-name.tsx";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/same/same-stage.module.css";
import stage from "#web/stage/stage.module.css";

interface SameStageProps {
  round: RoundView;
  ask: SameView;
}

export const SameStage = ({ round, ask }: SameStageProps) => {
  const { people, me, isHost, isOnePhone } = useView();
  const { isMe, say, raise } = useSame(ask);
  const isPlaying = me !== null;
  const isRaising = isHost && people.some(person => !person.isGone && isByHand(person));
  const hint = isOnePhone ? "اللي يرفع يده، اضغط اسمه" : "اللي جواله مقفّل يرفع يده، واضغط اسمه";
  return (
    <section className={cx(stage.round, isHost && stage.hosted)}>
      <header className={stage.head}>
        <Art name="segment-same" className={stage.art} />
        <StageName segment="same" />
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
          {isRaising && <p className={styles.hint}>{hint}</p>}
          <SameCrowd ask={ask} onRaise={raise} />
        </div>
      </div>
    </section>
  );
};

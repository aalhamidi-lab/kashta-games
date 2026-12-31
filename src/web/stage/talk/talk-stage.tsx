import type { TurnView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { DeclineButton } from "#web/stage/decline-button.tsx";
import { LapDone } from "#web/stage/results/lap-done.tsx";
import { RatingPart } from "#web/stage/talk/rating-part.tsx";
import { SpeakerControls } from "#web/stage/talk/speaker-controls.tsx";
import { Speaker } from "#web/stage/talk/speaker.tsx";
import { TopicCard } from "#web/stage/talk/topic-card.tsx";
import { isInLap, lapText, leadOf, turnClock } from "#web/stage/talk/turn-parts.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/talk/talk-stage.module.css";

export const TalkStage = ({ turn }: { turn: TurnView }) => {
  const { settings } = useView();
  const { deck, phase, average, topic } = turn;
  const clock = turnClock(turn, settings);
  const lap = lapText(turn);
  return (
    <section className={cx(stage.round, styles.turn, phase === "rating" && styles.judged)}>
      <header className={stage.head}>
        <Art name={`segment-${deck}`} className={stage.art} />
        <h1 className={stage.name}>{SEGMENT_NAME[deck]}</h1>
        {lap !== null && <p className={stage.count}>{lap}</p>}
      </header>
      <div className={styles.person}>
        <Speaker turn={turn} />
        {clock !== null && <SaltTimer {...clock} />}
        {phase === "done" && average !== null && (
          <p className={styles.score}>
            <Art name="badge" />
            <span>{arabicNumber(average)}</span>
          </p>
        )}
      </div>
      {phase === "rating" && (
        <div className={styles.rating}>
          <RatingPart turn={turn} />
        </div>
      )}
      <div className={styles.about}>
        <LapDone />
        <TopicCard topic={topic} lead={leadOf(turn)} />
      </div>
      {phase !== "rating" && <SpeakerControls turn={turn} />}
      {phase === "ready" && isInLap(turn) && <DeclineButton person={turn.speaker} stage={turn.id} />}
    </section>
  );
};

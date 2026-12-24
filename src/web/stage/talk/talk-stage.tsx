import type { TurnView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { RatingPart } from "#web/stage/talk/rating-part.tsx";
import { SpeakerControls } from "#web/stage/talk/speaker-controls.tsx";
import { Speaker } from "#web/stage/talk/speaker.tsx";
import { TopicCard } from "#web/stage/talk/topic-card.tsx";
import { lapText, turnClock } from "#web/stage/talk/turn-parts.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/talk/talk-stage.module.css";

export const TalkStage = ({ turn }: { turn: TurnView }) => {
  const { settings } = useView();
  const { deck, phase, average, topic } = turn;
  const clock = turnClock(turn, settings);
  return (
    <section className={stage.round}>
      <header className={stage.head}>
        <Art name={`segment-${deck}`} className={stage.art} />
        <h1 className={stage.name}>{SEGMENT_NAME[deck]}</h1>
        {phase === "done" && <p className={stage.count}>{lapText(turn)}</p>}
      </header>
      <Speaker turn={turn} />
      {clock !== null && <SaltTimer {...clock} />}
      {phase === "done" && average !== null && (
        <p className={styles.score}>
          <Art name="badge" />
          <span>{arabicNumber(average)}</span>
        </p>
      )}
      {phase === "rating" && <RatingPart turn={turn} />}
      <TopicCard topic={topic} />
      {phase !== "rating" && <SpeakerControls turn={turn} />}
    </section>
  );
};

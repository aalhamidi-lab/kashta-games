import type { TurnView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { RatingPart } from "#web/stage/talk/rating-part.tsx";
import { SpeakerControls } from "#web/stage/talk/speaker-controls.tsx";
import { Speaker } from "#web/stage/talk/speaker.tsx";
import { TopicCard } from "#web/stage/talk/topic-card.tsx";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/talk/talk-stage.module.css";

export const TalkStage = ({ turn }: { turn: TurnView }) => {
  const { settings } = useView();
  const { deck, phase, endsAt, average, topic } = turn;
  const seconds = phase === "talking" ? settings.talkSeconds : settings.rateSeconds;
  return (
    <section className={stage.round}>
      <header className={stage.head}>
        <Art name={`segment-${deck}`} className={stage.art} />
        <h1 className={stage.name}>{SEGMENT_NAME[deck]}</h1>
      </header>
      <Speaker turn={turn} />
      {endsAt !== null && <SaltTimer startsAt={endsAt - seconds * 1000} endsAt={endsAt} />}
      {phase === "done" && average !== null && (
        <p className={styles.score}>
          <Art name="badge" />
          <span>{arabicNumber(average)}</span>
        </p>
      )}
      <TopicCard topic={topic} />
      {phase === "rating" ? <RatingPart turn={turn} /> : <SpeakerControls turn={turn} />}
    </section>
  );
};

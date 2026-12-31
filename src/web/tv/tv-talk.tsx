import type { TurnView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { lapText, leadOf, ratersIn, turnCaption, turnClock } from "#web/stage/talk/turn-parts.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvLapDone } from "#web/tv/tv-lap-done.tsx";
import { TvTopic } from "#web/tv/tv-topic.tsx";
import { Art } from "#web/ui/art.tsx";
import { Face } from "#web/ui/face.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-talk.module.css";

const noteOn = (turn: TurnView) => {
  if (turn.phase === "rating") return "قيّموا من جوالاتكم";
  return lapText(turn) ?? false;
};

export const TvTalk = ({ turn }: { turn: TurnView }) => {
  const { people, settings } = useView();
  const { deck, phase, average, topic } = turn;
  const clock = turnClock(turn, settings);
  const speaker = people.find(({ id }) => id === turn.speaker);
  return (
    <>
      <TvHead segment={deck} note={noteOn(turn)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        <div className={styles.talk}>
          {speaker !== undefined && (
            <div className={styles.speaker}>
              <Face face={speaker.face} isLively />
              <p className={styles.caption}>{turnCaption(turn, false)}</p>
              <h2 className={styles.name}>{speaker.name}</h2>
            </div>
          )}
          {phase === "done" && average !== null ? (
            <p className={styles.score}>
              <Art name="badge" />
              <span>{arabicNumber(average)}</span>
            </p>
          ) : (
            <TvTopic topic={topic} lead={leadOf(turn)} />
          )}
        </div>
        <TvLapDone />
      </Fit>
      {phase === "rating" && (
        <TvFaces
          label="المقيّمين"
          people={ratersIn(turn, people).map(({ id, name, face, hasRated }) => ({ id, name, face, isDone: hasRated }))}
        />
      )}
    </>
  );
};

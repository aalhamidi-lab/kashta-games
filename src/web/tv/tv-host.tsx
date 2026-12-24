import { Dock } from "#web/host/dock.tsx";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { RatingPart } from "#web/stage/talk/rating-part.tsx";
import { useHandAwards } from "#web/stage/use-hand-awards.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { TvMark } from "#web/tv/tv-mark.tsx";

import styles from "#web/tv/tv-controls.module.css";

// why: an iPhone mirrors what it shows, so a host who shows the screen from their own phone runs the game from it too.
export const TvHost = () => {
  const { stage } = useView();
  const awarding = useHandAwards();
  const isOnePhone = useIsOnePhone();
  const isTableRating = stage?.kind === "turn" && stage.phase === "rating" && stage.raters.length === 0;
  return (
    <div className={styles.host}>
      {awarding.guests.length > 0 && <HandAwards awarding={awarding} />}
      {isTableRating && <RatingPart turn={stage} />}
      {isOnePhone && stage?.kind === "closing" && <TvMark closing={stage} />}
      <Dock />
    </div>
  );
};

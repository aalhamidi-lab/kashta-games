import { isScored } from "#game/index.ts";
import { Dock } from "#web/host/dock.tsx";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { RatingPart } from "#web/stage/talk/rating-part.tsx";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/tv/tv-controls.module.css";

// why: an iPhone mirrors what it shows, so a host who shows the screen from their own phone runs the game from it too.
export const TvHost = () => {
  const { stage } = useView();
  const ask = stage?.kind === "round" && !stage.isOver && isScored(stage.segment) ? stage.ask : null;
  const isTableRating = stage?.kind === "turn" && stage.phase === "rating" && stage.raters.length === 0;
  return (
    <div className={styles.host}>
      {ask !== null && <HandAwards key={ask.id} />}
      {isTableRating && <RatingPart turn={stage} />}
      <Dock />
    </div>
  );
};

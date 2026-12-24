import type { TurnView } from "#game/index.ts";
import { turnCaption } from "#web/stage/talk/turn-parts.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/talk/talk-stage.module.css";

export const Speaker = ({ turn }: { turn: TurnView }) => {
  const { isSolo } = useTable();
  const { people, me } = useView();
  const speaker = people.find(({ id }) => id === turn.speaker);
  const isMine = !isSolo && me === turn.speaker;
  const isRating = turn.phase === "rating";
  return speaker === undefined ? null : (
    <div className={cx(styles.speaker, isRating && styles.beside)}>
      <Face face={speaker.face} size={isRating ? 72 : 104} />
      <div className={styles.who}>
        <p className={styles.turnOf}>{turnCaption(turn, isMine)}</p>
        <h2 className={styles.name}>{speaker.name}</h2>
      </div>
    </div>
  );
};

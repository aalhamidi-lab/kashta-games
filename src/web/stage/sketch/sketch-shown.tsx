import type { SketchView } from "#game/index.ts";
import { PaidList } from "#web/stage/party/paid-list.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { Paper } from "#web/stage/sketch/paper.tsx";
import { shownText, sketchPaid } from "#web/stage/sketch/sketch-words.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/sketch/sketch.module.css";

export const SketchShown = ({ sketch }: { sketch: SketchView }) => {
  const { people, me } = useView();
  return (
    <div className={styles.watch}>
      <Paper paper={sketch.paper} label={`رسمة ${nameOf(people, sketch.artist)}`} />
      <div className={styles.beside}>
        <h2 className={styles.answer}>{sketch.word}</h2>
        <p className={styles.note}>{shownText(sketch, me)}</p>
        <PaidList paid={sketchPaid(sketch)} />
      </div>
    </div>
  );
};

import type { SketchView } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { Paper } from "#web/stage/sketch/paper.tsx";
import { SketchForm } from "#web/stage/sketch/sketch-form.tsx";
import { SketchTries } from "#web/stage/sketch/sketch-tries.tsx";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/sketch/sketch.module.css";

// what: the drawing as it grows on the phone of everyone who has to guess it.
export const SketchWatch = ({ sketch }: { sketch: SketchView }) => {
  const { people, me } = useView();
  const isGuesser = me !== null && me !== sketch.artist;
  const hasFound = me !== null && sketch.found.includes(me);
  return (
    <div className={styles.watch}>
      <Paper paper={sketch.paper} label={`رسمة ${nameOf(people, sketch.artist)}`} />
      <div className={styles.beside}>
        {hasFound && <p className={styles.note}>عرفتها! لا تقولها لأحد</p>}
        {isGuesser && !hasFound && <SketchForm key={sketch.no} sketch={sketch} person={me} />}
        <SketchTries tries={sketch.tries} />
      </div>
    </div>
  );
};

import type { PersonView } from "#game/index.ts";
import { crowdShape } from "#web/stage/closing/crowd-shape.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/closing/crowned.module.css";

const PHOTO = 3;

// what: everyone who shares the first place of the evening, each under a crown.
export const Crowned = ({ winners }: { winners: PersonView[] }) => {
  const { inRow, share } = crowdShape(winners.length);
  return (
    <div
      className={cx(styles.faces, winners.length <= PHOTO && styles.photo)}
      style={{ "--in-row": inRow, "--share": share }}
    >
      {winners.map(({ id, face }) => (
        <span key={id} className={styles.face}>
          <Art name="crown" className={styles.crown} />
          <Face face={face} />
        </span>
      ))}
    </div>
  );
};

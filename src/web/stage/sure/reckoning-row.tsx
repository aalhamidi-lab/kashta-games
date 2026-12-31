import type { SureView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { signed } from "#web/stage/awards.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { bringInSight } from "#web/stage/sure/bring-in-sight.ts";
import { reckoningOf } from "#web/stage/sure/reckoning.ts";
import { useReckoned } from "#web/stage/sure/use-reckoned.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { PersonMark } from "#web/ui/person-mark.tsx";

import styles from "#web/stage/sure/reckoning-row.module.css";

// what: how sure everyone was, and then one by one what it brought them.
export const ReckoningRow = ({ ask }: { ask: SureView }) => {
  const { people } = useView();
  const all = reckoningOf(ask, people);
  const isPlain = isWithoutFaces(ask);
  const out = useReckoned(all.length, isPlain);
  return (
    <ul className={styles.row} aria-label="كم زاد وكم نقص">
      {all.map(({ person: { id, name, face }, points, stake }, place) => (
        <li key={id} ref={place === out - 1 ? bringInSight : undefined} className={styles.one}>
          <PersonMark name={name} face={face} isPlain={isPlain} />
          <span className={styles.name}>{name}</span>
          {place < out ? (
            <span className={cx(styles.chip, points > 0 ? styles.gain : styles.loss)}>{signed(points)}</span>
          ) : (
            <span className={styles.chip}>{arabicNumber(stake)}</span>
          )}
        </li>
      ))}
    </ul>
  );
};

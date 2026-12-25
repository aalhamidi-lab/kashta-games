import type { SureView } from "#game/index.ts";
import { SureLabel } from "#web/stage/sure/sure-label.tsx";
import { TONE } from "#web/stage/sure/tone.ts";
import { whoIsHowSure } from "#web/stage/sure/who-is-how-sure.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/sure/sure-groups.module.css";

const FEW = 8;
const MANY = 16;

// what: who is how sure, for everyone to see before the question is out.
export const SureGroups = ({ ask }: { ask: SureView }) => {
  const { people } = useView();
  const groups = whoIsHowSure(ask, people);
  const total = groups.flatMap(({ who }) => who).length;
  return (
    <ul className={cx(styles.groups, total > FEW && styles.crowded, total > MANY && styles.packed)}>
      {groups.map(({ points, who }) => (
        <li
          key={points}
          className={cx(styles.group, who.length === 0 && styles.empty)}
          style={{ "--tone": TONE[points] }}
        >
          <SureLabel points={points} />
          <ul className={styles.who}>
            {who.map(({ id, name, face }) => (
              <li key={id} className={styles.one}>
                <Face face={face} />
                <span className={styles.name}>{name}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};

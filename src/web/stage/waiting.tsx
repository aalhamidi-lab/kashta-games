import type { AskView } from "#game/index.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/waiting.module.css";

// what: who has answered and who the table is still waiting for, without saying who was right.
export const Waiting = ({ ask }: { ask: AskView }) => {
  const { people } = useView();
  const done = new Set(ask.done);
  const shown = people.filter(({ id }) => done.has(id) || ask.waiting.includes(id));
  return shown.length === 0 ? null : (
    <ul className={styles.waiting} aria-label="اللي جاوبوا">
      {shown.map(({ id, name, face }) => (
        <li key={id} className={cx(styles.one, !done.has(id) && styles.pending)}>
          <Face face={face} size={42} />
          {done.has(id) && (
            <span className={styles.tick}>
              <Icon name="check" />
            </span>
          )}
          <span className="hiddenText">{done.has(id) ? `${name} جاوب` : `ننتظر ${name}`}</span>
        </li>
      ))}
    </ul>
  );
};

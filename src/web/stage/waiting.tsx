import type { AskView } from "#game/index.ts";
import { whoAnswered } from "#web/stage/who-answered.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/waiting.module.css";

export const Waiting = ({ ask }: { ask: AskView }) => {
  const { people } = useView();
  const shown = whoAnswered(ask, people);
  return shown.length === 0 ? null : (
    <ul className={styles.waiting} aria-label="اللي جاوبوا">
      {shown.map(({ id, name, face, isDone, note }) => (
        <li key={id} className={cx(styles.one, !isDone && styles.pending)}>
          <Face face={face} size={42} />
          {(isDone || note !== null) && (
            <span className={cx(styles.tick, note !== null && styles.note)}>{note ?? <Icon name="check" />}</span>
          )}
          <span className="hiddenText">{isDone ? `${name} جاوب` : `ننتظر ${name}`}</span>
        </li>
      ))}
    </ul>
  );
};

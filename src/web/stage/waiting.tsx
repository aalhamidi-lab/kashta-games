import type { AskView } from "#game/index.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { whoAnswered } from "#web/stage/who-answered.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { PersonMark } from "#web/ui/person-mark.tsx";

import styles from "#web/stage/waiting.module.css";

export const Waiting = ({ ask }: { ask: AskView }) => {
  const { people } = useView();
  const shown = whoAnswered(ask, people);
  const isPlain = isWithoutFaces(ask);
  return shown.length === 0 ? null : (
    <ul className={styles.waiting} aria-label="اللي جاوبوا">
      {shown.map(({ id, name, face, isDone, note }) => (
        <li key={id} className={cx(styles.one, !isDone && styles.pending)}>
          <PersonMark name={name} face={face} isPlain={isPlain} size={42} />
          {(isDone || note !== null) && (
            <span className={cx(styles.tick, note !== null && styles.note)}>{note ?? <Icon name="check" />}</span>
          )}
          <span className="hiddenText">{isDone ? `وصل جواب ${name}` : `ننتظر ${name}`}</span>
        </li>
      ))}
    </ul>
  );
};

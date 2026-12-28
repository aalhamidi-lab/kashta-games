import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/waiting.module.css";

interface PartyFacesProps {
  label: string;
  waitedFor: string[];
  done: string[];
}

export const PartyFaces = ({ label, waitedFor, done }: PartyFacesProps) => {
  const { people } = useView();
  return (
    <ul className={styles.waiting} aria-label={label}>
      {people
        .filter(({ id, isGone }) => !isGone && waitedFor.includes(id))
        .map(({ id, name, face }) => {
          const isDone = done.includes(id);
          return (
            <li key={id} className={cx(styles.one, !isDone && styles.pending)}>
              <Face face={face} size={42} />
              {isDone && (
                <span className={styles.tick}>
                  <Icon name="check" />
                </span>
              )}
              <span className="hiddenText">{isDone ? `تم: ${name}` : `ننتظر ${name}`}</span>
            </li>
          );
        })}
    </ul>
  );
};

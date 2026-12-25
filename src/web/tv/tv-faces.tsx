import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/tv/tv-people.module.css";

const ONE_ROW = 15;

interface TvFacesProps {
  label: string;
  // what: whoever has a note shows it in the place of the mark.
  people: { id: string; face: number; name: string; isDone: boolean; note?: string | null }[];
  mark?: "check" | "close";
}

// what: everyone the game waits for, and who is done.
export const TvFaces = ({ label, people, mark = "check" }: TvFacesProps) => (
  <ul className={cx(styles.strip, people.length > ONE_ROW && styles.crowded)} aria-label={label}>
    {people.map(({ id, face, name, isDone, note = null }) => (
      <li key={id} className={cx(styles.one, !isDone && styles.pending)}>
        <span className={styles.face}>
          <Face face={face} />
          {note !== null && <span className={styles.score}>{note}</span>}
          {isDone && note === null && (
            <span className={cx(styles.mark, mark === "close" && styles.out)}>
              <Icon name={mark} />
            </span>
          )}
        </span>
        <span className={styles.name}>{name}</span>
      </li>
    ))}
  </ul>
);

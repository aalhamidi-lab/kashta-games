import { titleWords } from "#web/copy/titles.ts";
import type { Titled } from "#web/stage/titles/use-titles.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/titles/title-list.module.css";

interface TitleListProps {
  titles: Titled[];
  label: string;
}

export const TitleList = ({ titles, label }: TitleListProps) => {
  const { me } = useView();
  return (
    <ul className={styles.list} aria-label={label}>
      {titles.map(titled => {
        const { title, reason } = titleWords(titled);
        const { person, who } = titled;
        return (
          <li key={person} className={cx(styles.one, person === me && styles.mine)}>
            <span className={styles.face}>
              <Face face={who.face} />
            </span>
            <span className={styles.words}>
              <span className={styles.name}>{who.name}</span>
              <b className={styles.title}>{title}</b>
              <span className={styles.reason}>{reason}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
};

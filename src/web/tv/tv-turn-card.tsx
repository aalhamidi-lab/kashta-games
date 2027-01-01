import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-party.module.css";

interface TvTurnProps {
  person: string;
  title: string;
  hint: string;
}

export const TvTurn = ({ person, title, hint }: TvTurnProps) => {
  const { people } = useView();
  return (
    <div className={styles.who}>
      <Face face={people.find(({ id }) => id === person)?.face ?? 0} isLively />
      <div>
        <h2 className={styles.big}>{title}</h2>
        <p className={styles.hint}>{hint}</p>
      </div>
    </div>
  );
};

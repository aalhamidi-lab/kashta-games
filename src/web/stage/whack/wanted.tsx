import type { WhackView } from "#game/index.ts";
import { namesOf } from "#web/stage/awards.ts";
import { MyScore } from "#web/stage/hunt/my-score.tsx";
import { useWanted } from "#web/stage/whack/use-wanted.ts";
import { isLong, wantedName } from "#web/stage/whack/wanted-words.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/hunt/goal.module.css";

interface WantedProps {
  ask: WhackView;
  reader: string | null;
}

// what: the sign with whom to hit now, and whose turn it is for whoever only watches.
export const Wanted = ({ ask, reader }: WantedProps) => {
  const { people } = useView();
  const { no, head } = useWanted(ask);
  const [turnOf] = namesOf(people, [ask.player ?? ""]);
  const name = wantedName(head, reader);
  const isWatched = !ask.canPlay && turnOf !== undefined;
  return (
    <header className={cx(styles.goal, styles.wanted, isLong(name) && styles.long)}>
      <span key={no} className={cx(styles.portrait, styles.landing)}>
        <Face face={head.face} />
      </span>
      <div className={styles.words}>
        <p className={styles.label}>{isWatched ? `الدور على ${turnOf}` : "اجلد"}</p>
        <h1 className={styles.name}>{isWatched ? `اجلد ${name}` : name}</h1>
      </div>
      {ask.canPlay && <MyScore ask={ask} />}
    </header>
  );
};

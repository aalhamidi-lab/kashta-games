import { winnerWords } from "#web/copy/closing.ts";
import { CalledPlace } from "#web/stage/closing/called-place.tsx";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { Crowned } from "#web/stage/closing/crowned.tsx";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import called from "#web/stage/closing/called-place.module.css";
import styles from "#web/stage/closing/winner.module.css";

// why: more names than that would push the ten marks under the host's bar, and the list of points has them all.
const MOST_NAMED = 5;

// what: whoever won the evening, under a crown. Without any points the whole gathering takes it.
export const Winner = () => {
  const { people } = useView();
  const { winners, caption, title, detail } = winnerWords(people, MOST_NAMED);
  const place = useCalling();
  return (
    <div className={called.stand}>
      {place !== null && <CalledPlace place={place} />}
      <div className={cx(styles.winner, place !== null && called.veiled)}>
        {winners.length === 0 ? <Art name="mascot-cheer" className={styles.mascot} /> : <Crowned winners={winners} />}
        <div className={styles.words}>
          <p className={styles.caption}>{caption}</p>
          <h1 className={styles.name}>{title}</h1>
          {detail !== "" && <p className={styles.detail}>{detail}</p>}
        </div>
      </div>
    </div>
  );
};

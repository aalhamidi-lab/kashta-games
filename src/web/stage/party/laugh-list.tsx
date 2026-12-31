import type { FunnyView } from "#game/index.ts";
import { funniestIn, laughText, othersIn, writerText } from "#web/stage/party/laughs.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/party/found.module.css";

// what: the funniest, which comes out last, and under it the others with whoever wrote them.
export const LaughList = ({ funny }: { funny: FunnyView }) => {
  const { people } = useView();
  const others = othersIn(funny);
  return (
    <div className={styles.found}>
      {funniestIn(funny).map((best, place) => (
        <div key={best.id} className={cx(styles.truth, styles.best)} style={{ "--turn": others.length }}>
          <span className={styles.wait} aria-hidden>
            {place === 0 ? "والأطرف…" : "ومعها…"}
          </span>
          <Grains kind="burst" className={styles.grains} />
          <span className={styles.tick}>
            <Icon name="trophy" />
          </span>
          <b className={styles.text}>{best.text}</b>
          <span className={styles.who}>{`${writerText(best, people)}، ${laughText(best, people)}`}</span>
        </div>
      ))}
      <ul className={styles.lies} aria-label="باقي التكملات">
        {others.map((one, place) => (
          <li
            key={one.id}
            className={cx(styles.lie, one.voters.length > 0 && styles.worked)}
            style={{ "--turn": place }}
          >
            <b className={styles.text}>{one.text}</b>
            <span className={styles.author}>{writerText(one, people)}</span>
            {one.voters.length > 0 && <span className={styles.who}>{laughText(one, people)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

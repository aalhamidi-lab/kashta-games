import type { BluffView } from "#game/index.ts";
import { authorText, fooledText, knewText, liesIn, truthIn } from "#web/stage/party/found.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/party/found.module.css";

// what: the truth, and under it every lie with whoever wrote it and whoever fell for it.
export const FoundList = ({ bluff }: { bluff: BluffView }) => {
  const { people } = useView();
  const lies = liesIn(bluff);
  return (
    <div className={styles.found}>
      <div className={styles.truth} style={{ "--turn": lies.length }}>
        <span className={styles.wait} aria-hidden>
          والصحيح…
        </span>
        <span className={styles.tick}>
          <Icon name="check" />
        </span>
        <b className={styles.text}>{truthIn(bluff)?.text}</b>
        <span className={styles.who}>{knewText(bluff, people)}</span>
      </div>
      <ul className={styles.lies} aria-label="الأجوبة المخترعة">
        {lies.map((lie, place) => (
          <li
            key={lie.id}
            className={cx(styles.lie, lie.voters.length > 0 && styles.worked)}
            style={{ "--turn": place }}
          >
            <b className={styles.text}>{lie.text}</b>
            <span className={styles.author}>{authorText(lie, people)}</span>
            <span className={styles.who}>{fooledText(lie, people)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

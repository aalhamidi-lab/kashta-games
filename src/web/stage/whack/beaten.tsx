import type { WhackView } from "#game/index.ts";
import { counted, HITS } from "#web/copy/arabic.ts";
import { nameOf } from "#web/stage/whack/wanted-words.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/whack/beaten.module.css";

const MOST_SHOWN = 3;

// what: who was hit the most, by everyone together.
export const Beaten = ({ ask: { heads, beaten } }: { ask: WhackView }) => {
  const ranked = heads
    .map((head, place) => ({ face: head.face, name: nameOf(head), times: beaten?.[place] ?? 0 }))
    .filter(({ times }) => times > 0)
    .sort((a, b) => b.times - a.times)
    .slice(0, MOST_SHOWN);
  const most = ranked[0]?.times ?? 0;
  if (ranked.length === 0) return <p className={cx(styles.beaten, styles.title)}>ما انجلد أحد</p>;
  return (
    <div className={styles.beaten}>
      <h2 className={styles.title}>مين انجلد أكثر؟</h2>
      <ul className={styles.list}>
        {ranked.map(({ face, name, times }) => (
          <li key={face} className={cx(styles.one, times === most && styles.most)}>
            <span className={styles.stand}>
              <Face face={face} />
            </span>
            <span className={styles.name}>{name}</span>
            <span className={styles.times}>{counted(times, HITS)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

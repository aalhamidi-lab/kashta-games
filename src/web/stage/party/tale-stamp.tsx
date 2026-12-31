import type { TaleView } from "#game/index.ts";
import { judgesText, kindOf } from "#web/stage/party/tale-words.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/tale.module.css";

// what: the tale with a stamp that falls on it, and then who had judged it right.
export const TaleStamp = ({ tale }: { tale: TaleView }) => {
  const { people } = useView();
  const { teller, topic, isTrue } = tale;
  if (isTrue === null) return null;
  return (
    <div className={styles.verdict}>
      <Face face={people.find(({ id }) => id === teller)?.face ?? 0} />
      <p className={styles.topic}>{topic}</p>
      <p className={cx(styles.stamp, isTrue ? styles.true : styles.made)} role="status">
        {`${kindOf(isTrue)}!`}
      </p>
      {judgesText(tale, people).map(line => (
        <p key={line} className={styles.judges}>
          {line}
        </p>
      ))}
    </div>
  );
};

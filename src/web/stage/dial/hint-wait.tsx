import type { DialView } from "#game/index.ts";
import { DialBoard } from "#web/stage/dial/dial-board.tsx";
import { Gauge } from "#web/stage/dial/gauge.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

// what: for everyone else while the word is written: the strip, and the star nowhere on it.
export const HintWait = ({ dial }: { dial: DialView }) => {
  const { people } = useView();
  return (
    <DialBoard>
      <div className={styles.card}>
        <p className={styles.swapped}>النجمة مخبّاة على هذا الشريط</p>
        <h2 className={styles.question}>{`ننتظر كلمة ${nameOf(people, dial.giver)}`}</h2>
      </div>
      <Gauge from={dial.from} to={dial.to} target={null} />
    </DialBoard>
  );
};

import type { TaleView } from "#game/index.ts";
import { taleTitle } from "#web/stage/party/tale-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/party.module.css";

// what: who tells it and what about, for everyone who only listens.
export const TaleWho = ({ tale, hint }: { tale: TaleView; hint: string }) => {
  const { people, me } = useView();
  return (
    <div className={styles.pass}>
      <Face face={people.find(({ id }) => id === tale.teller)?.face ?? 0} isLively />
      <h2 className={styles.big}>{taleTitle(tale, people, me)}</h2>
      <p className={styles.topic}>{`عن: ${tale.topic}`}</p>
      <p className={styles.hint}>{hint}</p>
    </div>
  );
};

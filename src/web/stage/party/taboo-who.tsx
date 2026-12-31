import type { TabooView } from "#game/index.ts";
import { gotText } from "#web/stage/party/party-words.ts";
import { whoWords } from "#web/stage/party/who-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/party.module.css";

// what: who describes and who judges, for everyone who does not see the word.
export const TabooWho = ({ taboo }: { taboo: TabooView }) => {
  const view = useView();
  const { title, hint } = whoWords(taboo, view);
  return (
    <div className={styles.pass}>
      <Face face={view.people.find(({ id }) => id === taboo.speaker)?.face ?? 0} isLively />
      <h2 className={styles.big}>{title}</h2>
      <p className={styles.hint}>{hint}</p>
      {taboo.step === "talking" && <p className={styles.score}>{gotText(taboo)}</p>}
    </div>
  );
};

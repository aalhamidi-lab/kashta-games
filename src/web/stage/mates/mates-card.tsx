import type { MatesView } from "#game/index.ts";
import { matesTitle } from "#web/stage/mates/mates-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/mates/mates-card.module.css";

// what: who is being guessed about, and what. The television draws it with sizes of its own.
export const MatesCard = ({ ask, me }: { ask: MatesView; me: string | null }) => {
  const { people } = useView();
  const face = people.find(({ id }) => id === ask.about)?.face ?? 0;
  return (
    <div className={styles.card}>
      <Face face={face} />
      <div className={styles.words}>
        <p className={styles.who}>{matesTitle(ask, people, me)}</p>
        <h2 className={styles.text}>{ask.text}</h2>
      </div>
    </div>
  );
};

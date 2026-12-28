import type { OutsiderView } from "#game/index.ts";
import { catchersText, caughtTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/caught-card.module.css";

export const CaughtCard = ({ game }: { game: OutsiderView }) => {
  const { people } = useView();
  return (
    <div className={styles.card}>
      <Face face={people.find(({ id }) => id === game.outsider)?.face ?? 0} />
      <div>
        <h2 className={styles.title}>{caughtTitle(game, people)}</h2>
        <p className={styles.detail}>{catchersText(game, people)}</p>
      </div>
    </div>
  );
};

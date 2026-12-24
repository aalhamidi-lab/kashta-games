import { winnerWords } from "#web/copy/closing.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/closing/winner.module.css";

const MOST_FACES = 3;

// what: whoever won the evening, under a crown. Without any points the whole gathering takes it.
export const Winner = () => {
  const { people } = useView();
  const { winners, caption, title, detail } = winnerWords(people);
  useVerdictSound(winners.length > 0 ? "win" : "hello");
  return (
    <div className={styles.winner}>
      {winners.length === 0 ? (
        <Art name="mascot-cheer" className={styles.mascot} />
      ) : (
        <div className={styles.faces}>
          {winners.slice(0, MOST_FACES).map(({ id, face }) => (
            <span key={id} className={styles.face}>
              <Art name="crown" className={styles.crown} />
              <Face face={face} />
            </span>
          ))}
        </div>
      )}
      <div className={styles.words}>
        <p className={styles.caption}>{caption}</p>
        <h1 className={styles.name}>{title}</h1>
        {detail !== "" && <p className={styles.detail}>{detail}</p>}
      </div>
    </div>
  );
};

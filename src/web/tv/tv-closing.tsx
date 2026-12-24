import type { ClosingView } from "#game/index.ts";
import { tableMarkWords, winnerWords } from "#web/copy/closing.ts";
import { useRevealSound } from "#web/stage/closing/use-reveal-sound.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { Art } from "#web/ui/art.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-closing.module.css";

const MOST_FACES = 3;

export const TvClosing = ({ closing }: { closing: ClosingView }) => {
  const { people } = useView();
  const { winners, caption, title, detail } = winnerWords(people);
  const isOnePhone = useIsOnePhone();
  const table = tableMarkWords(closing, isOnePhone);
  const { average, rated, waiting } = closing;
  const asked = people.filter(({ id }) => rated.includes(id) || waiting.includes(id));
  useVerdictSound(winners.length > 0 ? "win" : "hello");
  useRevealSound();
  return (
    <>
      <TvHead segment="closing" note={false} clock={null} />
      <Fit>
        <div className={styles.closing}>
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
            <p className={styles.caption}>{caption}</p>
            <h2 className={styles.name}>{title}</h2>
            <p className={styles.caption}>{detail}</p>
          </div>
          <div className={styles.table}>
            {average === null ? (
              <>
                <p className={styles.question}>كم تستاهل اللعبة من ١٠؟</p>
                <p className={styles.note}>{isOnePhone ? table.note : "قيّموا من جوالاتكم"}</p>
              </>
            ) : (
              <>
                <p className={styles.score}>
                  <Art name="badge" />
                  <span>{table.mark}</span>
                </p>
                <p className={styles.note}>{table.title}</p>
                <p className={styles.note}>{table.note}</p>
              </>
            )}
          </div>
        </div>
      </Fit>
      <TvFaces
        label="المقيّمين"
        people={asked.map(({ id, name, face }) => ({ id, name, face, isDone: rated.includes(id) }))}
      />
    </>
  );
};

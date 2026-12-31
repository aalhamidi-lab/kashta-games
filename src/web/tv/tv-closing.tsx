import type { ClosingView } from "#game/index.ts";
import { tableMarkWords, winnerWords } from "#web/copy/closing.ts";
import { CalledPlace } from "#web/stage/closing/called-place.tsx";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { Crowned } from "#web/stage/closing/crowned.tsx";
import { useRevealSound } from "#web/stage/closing/use-reveal-sound.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvBoxes } from "#web/tv/tv-boxes.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";

import called from "#web/stage/closing/called-place.module.css";
import styles from "#web/tv/tv-closing.module.css";

export const TvClosing = ({ closing }: { closing: ClosingView }) => {
  const { people } = useView();
  const { winners, caption, title, detail } = winnerWords(people);
  const isOnePhone = useIsOnePhone();
  const table = tableMarkWords(closing, isOnePhone);
  const { average, rated, waiting } = closing;
  const asked = people.filter(({ id }) => rated.includes(id) || waiting.includes(id));
  const place = useCalling();
  useRevealSound();
  if (place !== null) {
    return (
      <>
        <TvHead segment="closing" note={false} clock={null} />
        <div className={cx(called.stand, styles.stand, styles.alone)}>
          <CalledPlace place={place} />
        </div>
      </>
    );
  }
  return (
    <>
      {winners.length > 0 && <Grains kind="rain" />}
      <TvHead segment="closing" note={false} clock={null} />
      <Fit>
        <div className={styles.closing}>
          <div className={styles.stand}>
            <div className={styles.winner}>
              {winners.length === 0 ? (
                <Art name="mascot-cheer" className={styles.mascot} />
              ) : (
                <Crowned winners={winners} />
              )}
              <p className={styles.caption}>{caption}</p>
              <h2 className={styles.name}>{title}</h2>
              <p className={styles.caption}>{detail}</p>
            </div>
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
          <TvBoxes closing={closing} />
        </div>
      </Fit>
      <TvFaces
        label="المقيّمين"
        people={asked.map(({ id, name, face }) => ({ id, name, face, isDone: rated.includes(id) }))}
      />
    </>
  );
};

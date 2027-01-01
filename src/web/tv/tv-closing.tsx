import type { ClosingView } from "#game/index.ts";
import { tableMarkWords, winnerWords } from "#web/copy/closing.ts";
import { Crowned } from "#web/stage/closing/crowned.tsx";
import { useRatingDue } from "#web/stage/closing/use-rating-due.ts";
import { useRevealSound } from "#web/stage/closing/use-reveal-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvBoxes } from "#web/tv/tv-boxes.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";

import styles from "#web/tv/tv-closing.module.css";

export const TvClosing = ({ closing }: { closing: ClosingView }) => {
  const { people, isOnePhone } = useView();
  const { winners, caption, title, detail } = winnerWords(people);
  const table = tableMarkWords(closing, isOnePhone);
  const { average, rated } = closing;
  const askNote = isOnePhone ? table.note : "قيّموا من جوالاتكم";
  // why: once somebody has rated, the rest are told how many are still awaited.
  const note = rated.length > 0 && !isOnePhone ? table.title : askNote;
  const { isDue } = useRatingDue(closing);
  useRevealSound();
  return (
    <>
      {winners.length > 0 && <Grains kind="rain" />}
      <TvHead segment="closing" note={false} clock={null} />
      <Fit>
        <div className={cx(styles.closing, !isDue && styles.alone)}>
          <div className={styles.stand}>
            <div className={styles.winner}>
              {winners.length === 0 ? (
                <Art name="mascot-cheer" className={styles.mascot} />
              ) : (
                <Crowned winners={winners} />
              )}
              <div className={styles.words}>
                <p className={styles.caption}>{caption}</p>
                <h2 className={styles.name}>{title}</h2>
                <p className={styles.caption}>{detail}</p>
              </div>
            </div>
          </div>
          {isDue && (
            <div className={cx(styles.table, average !== null && styles.marked)}>
              {average === null ? (
                <>
                  <p className={styles.question}>{"كم يستاهل «ملح\u00a0اللمّة» من ١٠؟"}</p>
                  <p className={styles.note}>{note}</p>
                </>
              ) : (
                <>
                  <p className={styles.score}>
                    <Art name="badge" />
                    <span>{table.mark}</span>
                  </p>
                  <div className={styles.words}>
                    <p className={styles.note}>{table.title}</p>
                    <p className={styles.note}>{table.note}</p>
                  </div>
                </>
              )}
            </div>
          )}
          <TvBoxes key={closing.id} closing={closing} />
        </div>
      </Fit>
    </>
  );
};

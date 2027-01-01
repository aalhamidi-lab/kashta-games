import type { SureView } from "#game/index.ts";
import { namesOf } from "#web/stage/awards.ts";
import { SureLabel } from "#web/stage/sure/sure-label.tsx";
import { SureTopic } from "#web/stage/sure/sure-topic.tsx";
import { TONE } from "#web/stage/sure/tone.ts";
import { whoIsHowSure } from "#web/stage/sure/who-is-how-sure.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-how-sure.module.css";

// what: what the next question is about, how sure one can be, and in the end who is how sure.
export const TvHowSure = ({ ask }: { ask: SureView }) => {
  const { people } = useView();
  const isChosen = ask.step === "chosen";
  const [player] = namesOf(people, [ask.player ?? ""]);
  const asked = player === undefined ? "كم ثقتكم؟" : `الدور على ${player}`;
  const chosen = player === undefined ? "كل واحد وثقته" : `اختيار ${player}`;
  return (
    <div className={styles.sizes}>
      <SureTopic category={ask.category} />
      <p className={styles.asked}>{isChosen ? chosen : asked}</p>
      {!isChosen && <p className={styles.rule}>الصح يزيدك اللي تختاره، والغلط ينقصك</p>}
      <ul className={styles.choices}>
        {whoIsHowSure(ask, people).map(({ points, who }) => (
          <li
            key={points}
            className={cx(styles.one, isChosen && who.length === 0 && styles.empty)}
            style={{ "--tone": TONE[points] }}
          >
            <SureLabel points={points} />
            <ul className={styles.who}>
              {who.map(({ id, face, name }) => (
                <li key={id} className={styles.person}>
                  <Face face={face} />
                  <span className={styles.name}>{name}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
};

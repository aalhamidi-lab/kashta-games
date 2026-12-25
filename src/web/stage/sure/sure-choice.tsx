import { canPlayFor, SURE_POINTS, type SureView } from "#game/index.ts";
import { SureLabel } from "#web/stage/sure/sure-label.tsx";
import { purseText } from "#web/stage/sure/sure-words.ts";
import { TONE } from "#web/stage/sure/tone.ts";
import { useSure } from "#web/stage/sure/use-sure.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/sure/sure-choice.module.css";

const statusFor = ({ canPlay, player }: SureView, said: number | null) => {
  if (!canPlay) return "كل واحد يختار من جواله";
  if (said === null) return "الصح يزيدك اللي تختاره، والغلط ينقصك";
  return player === null ? "وصل اختيارك، ننتظر الباقين" : "على بركة الله!";
};

export const SureChoice = ({ ask }: { ask: SureView }) => {
  const { me } = useView();
  const { said, say } = useSure(ask);
  const purse = ask.purses[ask.player ?? me ?? ""];
  return (
    <div className={cx(styles.choice, purse === 0 && styles.broke)}>
      <h2 className={styles.asked}>كم ثقتك؟</h2>
      {purse !== undefined && <p className={styles.purse}>{purseText(purse)}</p>}
      <div className={styles.points} role="group" aria-label="كم ثقتك">
        {SURE_POINTS.map(points => (
          <button
            key={points}
            type="button"
            className={cx(styles.one, said === points && styles.said, said !== null && said !== points && styles.rest)}
            style={{ "--tone": TONE[points] }}
            disabled={!ask.canPlay || said !== null || !canPlayFor(purse ?? 0, points)}
            aria-pressed={said === points}
            onClick={() => void say(points)}
          >
            <SureLabel points={points} />
          </button>
        ))}
      </div>
      <p className={cx(stage.status, styles.status)}>{statusFor(ask, said)}</p>
    </div>
  );
};

import { canPlayFor, SURE_POINTS, type SureView } from "#game/index.ts";
import { SureLabel } from "#web/stage/sure/sure-label.tsx";
import { purseText } from "#web/stage/sure/sure-words.ts";
import { TONE } from "#web/stage/sure/tone.ts";
import { useSure } from "#web/stage/sure/use-sure.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import stage from "#web/stage/stage.module.css";
import styles from "#web/stage/sure/sure-choice.module.css";

const othersText = ({ player, step }: SureView) => {
  if (player === null) return "كل واحد يختار من جواله";
  return step === "choosing" ? "ننتظر الاختيار" : "انختارت الثقة، والسؤال جاي";
};

const statusFor = (ask: SureView, said: number | null) => {
  const { canPlay, player } = ask;
  if (!canPlay) return othersText(ask);
  if (said === null) return "الصح يزيدك اللي تختاره، والغلط ينقصك";
  return player === null ? "وصل اختيارك، ننتظر الباقين" : "على بركة الله!";
};

export const SureChoice = ({ ask }: { ask: SureView }) => {
  const { me } = useView();
  const { said, say } = useSure(ask);
  const purse = ask.purses[ask.player ?? me ?? ""];
  // why: whoever only watches would read the points of the one whose turn it is as their own.
  const isMine = ask.canPlay || ask.player === null;
  return (
    <div className={cx(styles.choice, purse === 0 && styles.broke)}>
      <h2 className={styles.asked}>{isMine ? "كم ثقتك؟" : "كم الثقة؟"}</h2>
      {isMine && purse !== undefined && <p className={styles.purse}>{purseText(purse)}</p>}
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

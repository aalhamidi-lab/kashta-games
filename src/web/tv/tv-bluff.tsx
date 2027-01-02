import type { BluffView } from "#game/index.ts";
import { FoundList } from "#web/stage/party/found-list.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { MIXING, wonTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { cx } from "#web/ui/cx.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-bluff.module.css";
import round from "#web/tv/tv-round.module.css";

const HINT = {
  writing: "كل واحد يألّف بالسر جواب غلط يصدّقونه",
  checking: "المدير يقرأ الأجوبة، وتطلع لكم الحين",
  choosing: "وين الجواب الصحيح؟",
} as const;

const hintFor = (step: keyof typeof HINT, { isSwapped, isMixing }: BluffView) => {
  if (isMixing) return MIXING;
  return isSwapped && step === "writing" ? "تبدّل السؤال للكل، اكتبوا من جديد" : HINT[step];
};

// why: the host may have this page open in their own browser, so what they still have to check never shows here.
export const TvBluff = ({ bluff }: { bluff: BluffView }) => {
  const { people } = useView();
  const { step, text, answers, reference, gains, order, written, voted } = bluff;
  if (step === "over") return <TvPartyEnd title={wonTitle(bluff, people)} details={[]} gains={gains} />;
  const clock = partyClock(bluff);
  const done = step === "writing" ? written : voted;
  const waited = people.filter(({ id, isGone }) => !isGone && order.includes(id));
  return (
    <>
      <TvHead segment="bluff" note={partyNote(bluff)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        <div className={round.card}>
          <h2 className={round.question}>{text}</h2>
          {step !== "shown" && <p className={round.category}>{hintFor(step, bluff)}</p>}
          {reference !== "" && (
            <p className={cx(round.reference, styles.source)} style={{ "--turn": bluff.found.length }}>
              {reference}
            </p>
          )}
        </div>
        {step === "choosing" && (
          <ul className={styles.answers} aria-label="الأجوبة">
            {answers.map(({ id, text: answer }) => (
              <li key={id}>{answer}</li>
            ))}
          </ul>
        )}
        {step === "shown" && (
          <div className={styles.sizes}>
            <FoundList bluff={bluff} />
          </div>
        )}
      </Fit>
      {(step === "writing" || step === "choosing") && (
        <TvFaces
          label={step === "writing" ? "اللي كتبوا" : "اللي اختاروا"}
          people={waited.map(({ id, name, face }) => ({ id, name, face, isDone: done.includes(id) }))}
        />
      )}
    </>
  );
};

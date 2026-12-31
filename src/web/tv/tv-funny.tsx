import type { FunnyView } from "#game/index.ts";
import { LaughList } from "#web/stage/party/laugh-list.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-bluff.module.css";
import round from "#web/tv/tv-round.module.css";

const HINT = {
  writing: "كل واحد يكمّلها بالسر بشي يضحّك",
  checking: "المدير يقرأ التكملات، وتطلع لكم الحين",
  choosing: "وش أطرف وحدة؟",
  shown: "ومين كتبها؟",
} as const;

const hintFor = (step: keyof typeof HINT, isSwapped: boolean) =>
  isSwapped && step === "writing" ? "تبدّل الموقف للكل، اكتبوا من جديد" : HINT[step];

// why: the host may have this page open in their own browser, so what they still have to check never shows here.
export const TvFunny = ({ funny }: { funny: FunnyView }) => {
  const { people } = useView();
  const { step, opening, isSwapped, answers, gains, order, written, voted } = funny;
  if (step === "over") return <TvPartyEnd title={wonTitle(funny, people)} details={[]} gains={gains} />;
  const clock = partyClock(funny);
  const done = step === "writing" ? written : voted;
  const waited = people.filter(({ id, isGone }) => !isGone && order.includes(id));
  return (
    <>
      <TvHead segment="funny" note={partyNote(funny)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        <div className={round.card}>
          <h2 className={round.question}>{opening}</h2>
          <p className={round.category}>{hintFor(step, isSwapped)}</p>
        </div>
        {step === "choosing" && (
          <ul className={styles.answers} aria-label="التكملات">
            {answers.map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ul>
        )}
        {step === "shown" && (
          <div className={styles.sizes}>
            <LaughList funny={funny} />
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

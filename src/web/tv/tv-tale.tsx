import type { TaleView } from "#game/index.ts";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { TaleStamp } from "#web/stage/party/tale-stamp.tsx";
import { taleTitle } from "#web/stage/party/tale-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { Face } from "#web/ui/face.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-party.module.css";

const HINT = {
  ready: "الاختيار بالسر: صدق ولا هياط",
  telling: "اسمعوا زين، بعدها تصوّتون",
  voting: "صوّتوا: صدق ولا هياط؟",
} as const;

export const TvTale = ({ tale }: { tale: TaleView }) => {
  const { people } = useView();
  const { step, teller, topic, voted, gains } = tale;
  if (step === "over") return <TvPartyEnd title={wonTitle(tale, people)} details={[]} gains={gains} />;
  const clock = partyClock(tale);
  const voters = people.filter(({ id, isGone }) => !isGone && id !== teller);
  return (
    <>
      <TvHead segment="tale" note={partyNote(tale)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        {step === "shown" ? (
          <div className={styles.sizes}>
            <TaleStamp tale={tale} />
          </div>
        ) : (
          <div className={styles.who}>
            <Face face={people.find(({ id }) => id === teller)?.face ?? 0} isLively />
            <div>
              <h2 className={styles.big}>{taleTitle(tale, people, null)}</h2>
              <p className={styles.hint}>{`عن: ${topic}`}</p>
              <p className={styles.hint}>{HINT[step]}</p>
            </div>
          </div>
        )}
      </Fit>
      {step === "voting" && (
        <TvFaces
          label="اللي صوّتوا"
          people={voters.map(({ id, name, face }) => ({ id, name, face, isDone: voted.includes(id) }))}
        />
      )}
    </>
  );
};

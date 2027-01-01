import type { TabooView } from "#game/index.ts";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { gotText, nameOf, paidText, wonTitle } from "#web/stage/party/party-words.ts";
import { SaidWords } from "#web/stage/party/said-words.tsx";
import { whoWords } from "#web/stage/party/who-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { Face } from "#web/ui/face.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-party.module.css";

// why: everyone who guesses sees this screen, so the word shows on it only once it is done with.
export const TvTaboo = ({ taboo }: { taboo: TabooView }) => {
  const { people } = useView();
  const { step, speaker, said, next, gains } = taboo;
  if (step === "over") return <TvPartyEnd title={wonTitle(taboo, people)} details={[]} gains={gains} />;
  const paid = step === "said" ? paidText(taboo) : null;
  const clock = partyClock(taboo);
  const { title, hint } = whoWords({ ...taboo, isDescribing: false }, { people, me: null, isHost: false });
  const nextText = next === null ? "خلصت الأدوار، باقي النتائج" : `الدور الجاي: ${nameOf(people, next)}`;
  return (
    <>
      <TvHead segment="taboo" note={partyNote(taboo)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        <div className={styles.who}>
          <Face face={people.find(({ id }) => id === speaker)?.face ?? 0} isLively />
          <div>
            <h2 className={styles.big}>{step === "said" ? gotText(taboo) : title}</h2>
            {paid !== null && <p className={styles.hint}>{paid}</p>}
            <p className={styles.hint}>{step === "said" ? nextText : hint}</p>
          </div>
        </div>
        <div className={styles.sizes}>
          <SaidWords said={said} isLive={step === "talking"} />
        </div>
      </Fit>
    </>
  );
};

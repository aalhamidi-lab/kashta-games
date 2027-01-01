import type { DialView } from "#game/index.ts";
import { dialPaid, shownText } from "#web/stage/dial/dial-words.ts";
import { Gauge } from "#web/stage/dial/gauge.tsx";
import { PaidList } from "#web/stage/party/paid-list.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { nameOf, wonTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";
import { TvTurn } from "#web/tv/tv-turn-card.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/tv/tv-craft.module.css";

const titleOf = ({ step, hint }: DialView, name: string) =>
  step === "hinting" ? `ننتظر كلمة ${name}` : hint || "ما انكتبت كلمة";

// why: a host may have this page open in their own browser, so the star waits here until it is out for everyone.
export const TvDial = ({ dial }: { dial: DialView }) => {
  const { people } = useView();
  const { step, giver, from, to, order, aimed, gains } = dial;
  if (step === "over") return <TvPartyEnd title={wonTitle(dial, people)} details={[]} gains={gains} />;
  const clock = partyClock(dial);
  const name = nameOf(people, giver);
  const isShown = step === "shown";
  const waited = people.filter(({ id, isGone }) => !isGone && order.includes(id));
  return (
    <>
      <TvHead segment="dial" note={partyNote(dial)} clock={clock !== null && <SaltTimer {...clock} />} />
      <Fit>
        {step === "ready" ? (
          <TvTurn person={giver} title={`الكلمة عند ${name}`} hint="كلمة وحدة تدلّكم على مكان النجمة" />
        ) : (
          <div className={styles.dial}>
            <h2 className={styles.big}>{titleOf(dial, name)}</h2>
            <Gauge from={from} to={to} target={isShown ? dial.target : null} aims={dial.aims} />
            {isShown && <p className={styles.hint}>{shownText(dial, null)}</p>}
            {isShown && <PaidList paid={dialPaid(dial)} />}
          </div>
        )}
      </Fit>
      {step === "aiming" && (
        <TvFaces
          label="اللي ثبّتوا"
          people={waited.map(({ id, name: who, face }) => ({ id, name: who, face, isDone: aimed.includes(id) }))}
        />
      )}
    </>
  );
};

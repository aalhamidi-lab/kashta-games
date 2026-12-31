import type { FunnyView } from "#game/index.ts";
import { Checking } from "#web/stage/party/checking.tsx";
import { FunnyPart } from "#web/stage/party/funny-part.tsx";
import { LaughList } from "#web/stage/party/laugh-list.tsx";
import { funniestIn, myLaughs, othersIn } from "#web/stage/party/laughs.ts";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/stage/party/bluff.module.css";
import stage from "#web/stage/stage.module.css";

export const FunnyStage = ({ funny }: { funny: FunnyView }) => {
  const { people, me } = useView();
  const { step, opening, isSwapped, gains } = funny;
  const clock = partyClock(funny);
  const mine = step === "shown" ? myLaughs(funny, me) : null;
  if (step === "over") return <PartyEnd segment="funny" title={wonTitle(funny, people)} details={[]} gains={gains} />;
  return (
    <section className={stage.round}>
      <PartyHead segment="funny" note={partyNote(funny)} isBrief>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <div className={styles.card}>
        {isSwapped && step === "writing" && <p className={styles.swapped}>تبدّل الموقف للكل، لأن فيه تكملة ما تناسب</p>}
        <h2 className={styles.question}>{opening}</h2>
      </div>
      {mine !== null && (
        <p className={styles.mine} style={{ "--turn": othersIn(funny).length + 1 }} role="status">
          {mine}
        </p>
      )}
      {step === "shown" && funniestIn(funny).length === 0 && <p className={styles.note}>ما أحد صوّت هالمرة</p>}
      {step === "checking" && <Checking bluff={funny} what="التكملات" />}
      {step === "shown" && <LaughList funny={funny} />}
      {(step === "writing" || step === "choosing") && <FunnyPart funny={funny} step={step} />}
    </section>
  );
};

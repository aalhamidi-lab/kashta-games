import type { BluffView } from "#game/index.ts";
import { BluffPart } from "#web/stage/party/bluff-part.tsx";
import { Checking } from "#web/stage/party/checking.tsx";
import { FoundList } from "#web/stage/party/found-list.tsx";
import { mineText } from "#web/stage/party/found.ts";
import { Mixing } from "#web/stage/party/mixing.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import styles from "#web/stage/party/bluff.module.css";
import stage from "#web/stage/stage.module.css";

const isAsked = (step: BluffView["step"]) => step === "writing" || step === "choosing";

export const BluffStage = ({ bluff }: { bluff: BluffView }) => {
  const { people, me } = useView();
  const { step, text, isSwapped, gains, reference } = bluff;
  const clock = partyClock(bluff);
  const Part = bluff.isMixing ? Mixing : BluffPart;
  const mine = step === "shown" ? mineText(bluff, me, people) : null;
  if (step === "over") return <PartyEnd segment="bluff" title={wonTitle(bluff, people)} details={[]} gains={gains} />;
  return (
    <section className={stage.round}>
      <PartyHead segment="bluff" note={partyNote(bluff)} isBrief>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <div className={styles.card}>
        {isSwapped && step === "writing" && <p className={styles.swapped}>تبدّل السؤال للكل، لأن فيه جواب ما يناسب</p>}
        <h2 className={styles.question}>{text}</h2>
        {reference !== "" && (
          <p className={styles.reference} style={{ "--turn": bluff.found.length }}>
            {reference}
          </p>
        )}
      </div>
      {mine !== null && (
        <p className={styles.mine} style={{ "--turn": bluff.found.length }} role="status">
          {mine}
        </p>
      )}
      {step === "checking" && <Checking bluff={bluff} what="الأجوبة" />}
      {step === "shown" && <FoundList bluff={bluff} />}
      {isAsked(step) && <Part bluff={bluff} step={step} />}
    </section>
  );
};

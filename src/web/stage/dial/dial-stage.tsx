import type { DialView } from "#game/index.ts";
import { DialPart } from "#web/stage/dial/dial-part.tsx";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";

export const DialStage = ({ dial }: { dial: DialView }) => {
  const { people } = useView();
  const clock = partyClock(dial);
  if (dial.step === "over") {
    return <PartyEnd segment="dial" title={wonTitle(dial, people)} details={[]} gains={dial.gains} />;
  }
  return (
    <section className={stage.round}>
      <PartyHead segment="dial" note={partyNote(dial)} isBrief>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <DialPart dial={dial} />
    </section>
  );
};

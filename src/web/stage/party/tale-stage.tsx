import type { TaleView } from "#game/index.ts";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { TalePart } from "#web/stage/party/tale-part.tsx";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";

export const TaleStage = ({ tale }: { tale: TaleView }) => {
  const { people } = useView();
  const clock = partyClock(tale);
  if (tale.step === "over") {
    return <PartyEnd segment="tale" title={wonTitle(tale, people)} details={[]} gains={tale.gains} />;
  }
  return (
    <section className={stage.round}>
      <PartyHead segment="tale" note={partyNote(tale)} isBrief>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <TalePart tale={tale} />
    </section>
  );
};

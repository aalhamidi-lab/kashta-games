import type { TabooView } from "#game/index.ts";
import { partyClock, partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { tabooTitle } from "#web/stage/party/party-words.ts";
import { TabooPart } from "#web/stage/party/taboo-part.tsx";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

import stage from "#web/stage/stage.module.css";

export const TabooStage = ({ taboo }: { taboo: TabooView }) => {
  const { people } = useView();
  const clock = partyClock(taboo);
  if (taboo.step === "over") {
    return <PartyEnd segment="taboo" title={tabooTitle(taboo, people)} details={[]} gains={taboo.gains} />;
  }
  return (
    <section className={stage.round}>
      <PartyHead segment="taboo" note={partyNote(taboo)} isBrief={taboo.card !== null}>
        {clock !== null && <SaltTimer {...clock} />}
      </PartyHead>
      <TabooPart taboo={taboo} />
    </section>
  );
};

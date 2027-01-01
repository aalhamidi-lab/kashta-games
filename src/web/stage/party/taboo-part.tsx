import type { TabooView } from "#game/index.ts";
import { DeclineButton } from "#web/stage/decline-button.tsx";
import { gotText, nameOf, paidText } from "#web/stage/party/party-words.ts";
import { SaidWords } from "#web/stage/party/said-words.tsx";
import { TabooTalk } from "#web/stage/party/taboo-talk.tsx";
import { TabooWho } from "#web/stage/party/taboo-who.tsx";
import { TakeBack } from "#web/stage/party/take-back.tsx";
import { useTaboo } from "#web/stage/party/use-taboo.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/party.module.css";

export const TabooPart = ({ taboo }: { taboo: TabooView }) => {
  const { people, me, isHost } = useView();
  const { start } = useTaboo(taboo);
  const { id, step, speaker, next, said } = taboo;
  const paid = paidText(taboo);
  if (step === "talking") return <TabooTalk taboo={taboo} />;
  if (step === "ready") {
    return (
      <>
        <TabooWho taboo={taboo} />
        {speaker === me && !isHost && (
          <Button tone="ink" size="big" isWide onClick={start}>
            ابدأ
          </Button>
        )}
        <DeclineButton person={speaker} stage={id} />
      </>
    );
  }
  return (
    <>
      <div className={styles.pass}>
        <h2 className={styles.big}>{gotText(taboo)}</h2>
        {paid !== null && <p className={styles.hint}>{paid}</p>}
        {next !== null && <p className={styles.hint}>{`الدور الجاي: ${nameOf(people, next)}`}</p>}
      </div>
      <SaidWords said={said} />
      <TakeBack taboo={taboo} />
    </>
  );
};

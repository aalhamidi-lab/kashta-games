import type { TabooView } from "#game/index.ts";
import { Guessers } from "#web/stage/party/guessers.tsx";
import { SaidWords } from "#web/stage/party/said-words.tsx";
import { TabooCard } from "#web/stage/party/taboo-card.tsx";
import { TabooWho } from "#web/stage/party/taboo-who.tsx";
import { useTaboo } from "#web/stage/party/use-taboo.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/party.module.css";

export const TabooTalk = ({ taboo }: { taboo: TabooView }) => {
  const { guessers, lastGot, got, pass, banCurrent, ban } = useTaboo(taboo);
  const { card, isDescribing, isJudging } = taboo;
  if (card === null) {
    return (
      <>
        <TabooWho taboo={taboo} />
        <SaidWords said={taboo.said} isLive />
      </>
    );
  }
  return (
    <div className={styles.talk}>
      <TabooCard card={card} />
      <div className={styles.controls}>
        {isDescribing && <Guessers people={guessers} onGot={got} />}
        {!isDescribing && <p className={styles.hint}>أنت الحكم: اضغط إذا انقالت الكلمة نفسها أو وحدة من الممنوعات</p>}
        <div className={styles.row}>
          {isDescribing && <Button onClick={pass}>تخطّها</Button>}
          {isJudging && (
            <Button tone="chili" size={isDescribing ? "regular" : "big"} onClick={banCurrent}>
              انقالت!
            </Button>
          )}
        </div>
        {isJudging && lastGot !== null && (
          <Button tone="plain" onClick={() => ban(lastGot.card)}>
            {`ألغِ «${lastGot.word}»، انقالت ممنوعة`}
          </Button>
        )}
      </div>
    </div>
  );
};

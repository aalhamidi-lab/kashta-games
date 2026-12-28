import type { TabooView } from "#game/index.ts";
import { Guessers } from "#web/stage/party/guessers.tsx";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { SaidWords } from "#web/stage/party/said-words.tsx";
import { TabooCard } from "#web/stage/party/taboo-card.tsx";
import { TabooWho } from "#web/stage/party/taboo-who.tsx";
import { TakeBack } from "#web/stage/party/take-back.tsx";
import { useTaboo } from "#web/stage/party/use-taboo.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/party.module.css";

export const TabooTalk = ({ taboo }: { taboo: TabooView }) => {
  const { guessers, take, got, pass, lastGot, ban, banCurrent } = useTaboo(taboo);
  const { card, isDescribing, isJudging, mustHandOver, speaker } = taboo;
  if (mustHandOver) return <PassPhone person={speaker} hint="الوصف يكمل من هذا الجوال" onReady={take} />;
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
          {isDescribing && isJudging && (
            <Button tone="mist" disabled={lastGot === null} onClick={() => lastGot !== null && ban(lastGot.card)}>
              ألغِ الكلمة السابقة
            </Button>
          )}
        </div>
        {!isDescribing && <TakeBack taboo={taboo} />}
      </div>
    </div>
  );
};

import { useState } from "react";

import type { TaleView } from "#game/index.ts";
import { DeclineButton } from "#web/stage/decline-button.tsx";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { TrueOrNot } from "#web/stage/party/true-or-not.tsx";
import { useTale } from "#web/stage/party/use-tale.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { useSinglePress } from "#web/ui/use-single-press.ts";

import styles from "#web/stage/party/bluff.module.css";

// what: whoever tells it says in secret whether it will be true, before anyone hears a word.
export const TaleChoice = ({ tale }: { tale: TaleView }) => {
  const { me } = useView();
  const isOnePhone = useIsOnePhone();
  const pressOnce = useSinglePress();
  const { choose, change } = useTale(tale);
  const [isReady, setIsReady] = useState(false);
  if (!isReady && (isOnePhone || tale.teller !== me)) {
    const uncover = () => pressOnce(() => setIsReady(true));
    return <PassPhone person={tale.teller} hint="الاختيار بالسر، وبعدها السالفة" onReady={uncover} />;
  }
  return (
    <>
      <div className={styles.card}>
        <p className={styles.swapped}>سولف لهم عن</p>
        <h2 className={styles.question}>{tale.topic}</h2>
      </div>
      <p className={styles.note}>اختر بالسر، ثم سولفها كأنها صارت</p>
      <TrueOrNot label="وش بتكون السالفة؟" hints={["صارت لي", "من راسي"]} onChoose={choose} />
      <Button tone="plain" onClick={change}>
        غيّر الموضوع
      </Button>
      <DeclineButton person={tale.teller} command={{ type: "declineTurn", game: tale.id, no: tale.no }} />
    </>
  );
};

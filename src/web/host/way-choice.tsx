import { hasEnded } from "#web/table/has-ended.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Chips } from "#web/ui/chips.tsx";

import styles from "#web/host/way-choice.module.css";

// why: a table where some have a phone and some do not plays two games at once, so the host picks one for everybody.
export const WayChoice = () => {
  const act = useAct();
  const { isOnePhone, stage } = useView();
  // why: a segment that is on was dealt for one way, and the crowning is still to be seen.
  const isOn = stage !== null && (stage.kind === "closing" || !hasEnded(stage));
  const choose = (isOne: boolean) => () => void act({ type: "way", isOnePhone: isOne });
  if (isOn) return <p className={styles.note}>طريقة اللعب تتغيّر بعد ما تخلص الفقرة، أو إذا اخترت فقرة ثانية</p>;
  return (
    <div className={styles.way}>
      <Chips
        label="كيف تلعبون؟"
        isEven
        chips={[
          { key: "phones", label: "كل واحد من جواله", isOn: !isOnePhone, onPress: choose(false) },
          { key: "one", label: "من جوال واحد", isOn: isOnePhone, onPress: choose(true) },
        ]}
      />
    </div>
  );
};

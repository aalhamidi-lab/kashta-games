import type { DishView } from "#game/index.ts";
import { DishStatus } from "#web/stage/dish/dish-status.tsx";
import { Keys } from "#web/stage/dish/keys.tsx";
import { Pot } from "#web/stage/dish/pot.tsx";
import { useCook } from "#web/stage/dish/use-cook.ts";
import { cookCall } from "#web/stage/turn/turn-call.ts";
import { Cells } from "#web/stage/word/cells.tsx";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/dish/dish-stage.module.css";
import stage from "#web/stage/stage.module.css";

export const DishStage = ({ ask }: { ask: DishView }) => {
  const view = useView();
  const { picked, canPick, pick } = useCook(ask);
  const { hint, cells, pinches, isRevealed } = ask;
  const call = cookCall(ask, view);
  const isSpokenFor = call?.isPassedOn ?? false;
  const order = isSpokenFor ? "اسمع الحرف واضغطه" : "وش الحرف الناقص؟ اضغطه";
  return (
    <div className={styles.dish}>
      <div className={styles.table}>
        <Pot pinches={pinches} />
        <h2 className={styles.hint}>{hint}</h2>
      </div>
      <div data-answer={isRevealed ? "" : undefined} className={stage.answer}>
        <Cells cells={cells} />
      </div>
      {!isRevealed && (
        <>
          <DishStatus ask={ask} order={ask.canCook ? order : ""} className={styles.status} call={call?.title ?? ""} />
          <Keys ask={ask} picked={picked} onPick={canPick ? letter => void pick(letter) : null} />
        </>
      )}
    </div>
  );
};

import type { ReactNode } from "react";

import type { DishView } from "#game/index.ts";
import { DishStatus } from "#web/stage/dish/dish-status.tsx";
import { Keys } from "#web/stage/dish/keys.tsx";
import { Pot } from "#web/stage/dish/pot.tsx";
import { callFor } from "#web/stage/turn/turn-call.ts";
import { Cells } from "#web/stage/word/cells.tsx";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";

import styles from "#web/tv/tv-dish.module.css";
import round from "#web/tv/tv-round.module.css";

interface TvDishProps {
  ask: DishView;
  note: string;
  clock: ReactNode;
}

export const TvDish = ({ ask, note, clock }: TvDishProps) => {
  const { people, isOnePhone } = useView();
  // why: a television in the host's own browser speaks to the whole room, and not to the host.
  const call = callFor(ask, { people, isOnePhone, me: null, isHost: false });
  const about = call === null ? {} : { title: call.title, face: call.face };
  return (
    <>
      <TvHead segment="dish" note={note} clock={clock} {...about} />
      <Fit>
        <div className={styles.dish}>
          <div className={styles.table}>
            <Pot pinches={ask.pinches} />
            <h2 className={round.question}>{ask.hint}</h2>
          </div>
          <Cells cells={ask.cells} />
          {!ask.isRevealed && (
            <>
              <DishStatus ask={ask} order="وش الحرف الناقص؟ والاختيار لصاحب الدور" className={styles.status} />
              <Keys ask={ask} onPick={null} />
            </>
          )}
        </div>
      </Fit>
      {ask.isRevealed && <TvVerdict ask={ask} segment="dish" />}
    </>
  );
};

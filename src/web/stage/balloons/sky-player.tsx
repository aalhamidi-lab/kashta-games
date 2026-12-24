import type { BalloonsView } from "#game/index.ts";
import { turnCall } from "#web/stage/balloons/turn-call.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/balloons/sky-player.module.css";

// what: whose turn it is when one phone goes around, and what the others have to do about it.
export const SkyPlayer = ({ ask }: { ask: BalloonsView }) => {
  const call = turnCall(ask, useView());
  return call === null ? null : (
    <div className={styles.player}>
      <Face face={call.face} />
      <div>
        <p className={styles.name}>{call.title}</p>
        {call.isPassedOn && <p className={styles.hint}>مرّروا الجوال</p>}
      </div>
    </div>
  );
};

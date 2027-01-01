import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/room/game-screen.module.css";

// why: the game must not end because the host's phone did.
export const AwayHost = () => {
  const act = useAct();
  const { me, isOnePhone } = useView();
  return (
    <div role="status" className={styles.away}>
      <span>المدير طلع من اللعبة</span>
      {(me !== null || isOnePhone) && (
        <Button size="small" tone="sun" onClick={() => void act({ type: "takeOver" })}>
          أنا أكمّل الإدارة
        </Button>
      )}
    </div>
  );
};

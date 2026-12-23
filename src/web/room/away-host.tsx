import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/room/game-screen.module.css";

// why: the game must not end because the host's phone did.
export const AwayHost = () => {
  const act = useAct();
  const { isHostAway, isHost, me } = useView();
  if (!isHostAway || isHost) return null;
  return (
    <div role="status" className={styles.notice}>
      <span>المدير طلع من اللعبة</span>
      {me !== null && (
        <Button size="small" tone="sun" onClick={() => void act({ type: "takeOver" })}>
          أنا أكمّل الإدارة
        </Button>
      )}
    </div>
  );
};

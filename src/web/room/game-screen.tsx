import { useState } from "react";

import { Dock } from "#web/host/dock.tsx";
import { AwayHost } from "#web/room/away-host.tsx";
import { Join } from "#web/room/join.tsx";
import { Standing } from "#web/room/standing.tsx";
import { TopBar } from "#web/room/top-bar.tsx";
import { useGameSounds } from "#web/room/use-game-sounds.ts";
import { useGround } from "#web/room/use-ground.ts";
import { useWakeLock } from "#web/room/use-wake-lock.ts";
import { StageSwitch } from "#web/stage/stage-switch.tsx";
import { useTable, useTableState, useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/room/game-screen.module.css";

export const GameScreen = () => {
  const { isSolo } = useTable();
  const { link } = useTableState();
  const { segment, me, isHost } = useView();
  const [isWatching, setIsWatching] = useState(false);
  const isJoining = !isSolo && me === null && !isWatching;
  const hasDock = isHost && !isJoining;
  useGround(isJoining ? "idle" : segment);
  useGameSounds();
  useWakeLock();
  return (
    <div className={cx(styles.screen, hasDock && styles.hosting)}>
      <TopBar isJoining={isJoining} onJoin={() => setIsWatching(false)} />
      <main className={styles.stage}>
        {link === "weak" && (
          <p role="status" className={styles.notice}>
            الاتصال ضعيف، نحاول نرجّعك… مكانك ونقاطك محفوظة
          </p>
        )}
        <AwayHost />
        {isJoining ? <Join onWatch={() => setIsWatching(true)} /> : <StageSwitch />}
      </main>
      {!isJoining && <Standing />}
      {hasDock && <Dock />}
    </div>
  );
};

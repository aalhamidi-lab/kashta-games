import { useState } from "react";

import { useWorldAhead } from "#web/globe/use-world.ts";
import { Dock } from "#web/host/dock.tsx";
import { AwayHost } from "#web/room/away-host.tsx";
import { Join } from "#web/room/join.tsx";
import { LastLine } from "#web/room/last-line.tsx";
import { SegmentsToSee } from "#web/room/segments-to-see.tsx";
import { Standing } from "#web/room/standing.tsx";
import { TopBar } from "#web/room/top-bar.tsx";
import { useGameSounds } from "#web/room/use-game-sounds.ts";
import { useGround } from "#web/room/use-ground.ts";
import { useNasheed } from "#web/room/use-nasheed.ts";
import { useTopOfStage } from "#web/room/use-top-of-stage.ts";
import { useWakeLock } from "#web/room/use-wake-lock.ts";
import { WatchingLine } from "#web/room/watching-line.tsx";
import { WeakLink } from "#web/room/weak-link.tsx";
import { useMoments } from "#web/sound/use-moments.ts";
import { useNarrator } from "#web/sound/use-narrator.ts";
import { useCeremony } from "#web/stage/closing/ceremony.ts";
import { useUnveiling } from "#web/stage/party/use-unveiled.ts";
import { StageSwitch } from "#web/stage/stage-switch.tsx";
import { useLiveStage } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Curtain } from "#web/ui/curtain.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/room/game-screen.module.css";

export const GameScreen = () => {
  const { segment, me, isHost, isHostAway, isOnePhone } = useView();
  const [isWatching, setIsWatching] = useState(false);
  const isJoining = !isOnePhone && me === null && !isWatching;
  const hasDock = isHost && !isJoining;
  const isHostless = isHostAway && !isHost;
  const shown = isJoining ? "idle" : segment;
  useGround(shown);
  useGameSounds();
  useMoments();
  useCeremony();
  useUnveiling();
  useNarrator();
  useLiveStage(!isJoining);
  useNasheed(!isJoining);
  useTopOfStage(isJoining);
  useWakeLock();
  useWorldAhead();
  return (
    <div className={cx(styles.screen, hasDock && styles.hosting, isHostless && styles.hostless)}>
      <WeakLink />
      <Curtain segment={shown} />
      <TopBar isJoining={isJoining} onJoin={() => setIsWatching(false)} />
      <WatchingLine />
      <main className={styles.stage}>{isJoining ? <Join onWatch={() => setIsWatching(true)} /> : <StageSwitch />}</main>
      {!isJoining && (
        <>
          <Standing />
          <SegmentsToSee />
        </>
      )}
      <LastLine isJoining={isJoining} />
      {hasDock && <Dock />}
      {isHostless && <AwayHost />}
    </div>
  );
};

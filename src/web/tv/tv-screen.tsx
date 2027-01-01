import { useWorldAhead } from "#web/globe/use-world.ts";
import { useGameSounds } from "#web/room/use-game-sounds.ts";
import { useGround } from "#web/room/use-ground.ts";
import { useNasheed } from "#web/room/use-nasheed.ts";
import { useWakeLock } from "#web/room/use-wake-lock.ts";
import { useMoments } from "#web/sound/use-moments.ts";
import { useNarrator } from "#web/sound/use-narrator.ts";
import { useCeremony } from "#web/stage/closing/ceremony.ts";
import { useUnveiling } from "#web/stage/party/use-unveiled.ts";
import { useLiveStage } from "#web/stage/use-verdict-sound.ts";
import { useTableState, useView } from "#web/table/use-table.ts";
import { TvControls } from "#web/tv/tv-controls.tsx";
import { TvLobby } from "#web/tv/tv-lobby.tsx";
import { TvSide } from "#web/tv/tv-side.tsx";
import { TvStage } from "#web/tv/tv-stage.tsx";
import { TvTurn } from "#web/tv/tv-turn.tsx";
import { useIsAwake } from "#web/tv/use-is-awake.ts";
import { useLoudSound } from "#web/tv/use-loud-sound.ts";
import { Credit } from "#web/ui/credit.tsx";
import { Curtain } from "#web/ui/curtain.tsx";
import { cx } from "#web/ui/cx.ts";
import { FullScreenIcon } from "#web/ui/full-screen-icon.tsx";

import styles from "#web/tv/tv.module.css";

export const TvScreen = () => {
  const { link } = useTableState();
  const { segment, stage, people, isOnePhone } = useView();
  const isAwake = useIsAwake();
  const isWaiting = stage === null && segment === "idle";
  // why: around one phone nobody else comes in, so the board has the names from the start.
  const isWayIn = isWaiting && !isOnePhone;
  useGround(segment);
  useGameSounds();
  useMoments();
  useCeremony();
  useUnveiling();
  useNarrator();
  useLiveStage(true);
  useNasheed(true);
  useWakeLock();
  useLoudSound();
  useWorldAhead();
  return (
    <>
      <div className={styles.slack} />
      <div className={cx(styles.units, styles.sizes, styles.screen)}>
        <main className={styles.main}>{isWaiting ? <TvLobby /> : <TvStage />}</main>
        <TvSide isWide={isWayIn} isSlim={isWayIn && people.some(({ isGone }) => !isGone)} />
        {link === "weak" && (
          <p role="status" className={styles.weak}>
            الاتصال ضعيف، نحاول نرجّعه…
          </p>
        )}
        <Credit className={styles.credit} />
        <Curtain segment={segment} />
        <TvTurn />
        <TvControls />
        <FullScreenIcon board={isWayIn ? "way-in" : "names"} isResting={!isAwake} />
      </div>
    </>
  );
};

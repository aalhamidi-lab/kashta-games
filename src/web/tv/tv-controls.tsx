import { useSyncExternalStore } from "react";

import { SoundButton } from "#web/room/sound-button.tsx";
import { goTo } from "#web/route.ts";
import { isTouched } from "#web/sound/cues.ts";
import { useTableState, useView } from "#web/table/use-table.ts";
import { TvHost } from "#web/tv/tv-host.tsx";
import { useHasBars } from "#web/tv/use-has-bars.ts";
import { useIsAwake } from "#web/tv/use-is-awake.ts";
import { cx } from "#web/ui/cx.ts";
import { useFullScreen } from "#web/ui/use-full-screen.ts";

import styles from "#web/tv/tv-controls.module.css";

// what: what a touch brings up over the screen: its own buttons, and the game's for the host who shows it.
export const TvControls = () => {
  const { code } = useTableState();
  const { isHost } = useView();
  const isAwake = useIsAwake();
  const { canFill, isFilled, toggle } = useFullScreen({ isSideways: true });
  const hasBars = useHasBars();
  const hasSound = useSyncExternalStore(isTouched.subscribe, isTouched.get);
  return (
    <div className={cx(styles.controls, isHost && styles.hosting, !isAwake && styles.resting)}>
      {hasBars && <p className={styles.hint}>اسحب الشاشة لفوق وتختفي أشرطة المتصفح</p>}
      <div className={styles.row}>
        <button type="button" className={styles.button} onClick={() => goTo(`/?g=${code}`)}>
          ارجع للعبة
        </button>
        {canFill && !isFilled && (
          <button type="button" className={cx(styles.button, styles.first)} onClick={toggle}>
            كبّر الشاشة
          </button>
        )}
        {hasSound ? (
          <SoundButton className={styles.button} />
        ) : (
          <button type="button" className={cx(styles.button, styles.first)}>
            شغّل الصوت
          </button>
        )}
      </div>
      {isHost && <TvHost />}
    </div>
  );
};

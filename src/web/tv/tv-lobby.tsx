import { useSyncExternalStore } from "react";

import { DEFAULT_SETTINGS, type GameView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { isTouched, muted } from "#web/sound/cues.ts";
import { standings } from "#web/stage/results/standings.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvCrowd } from "#web/tv/tv-crowd.tsx";
import { TvMenu } from "#web/tv/tv-menu.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-lobby.module.css";

const countFor = (count: number, { settings, isOnePhone }: Pick<GameView, "settings" | "isOnePhone">) => {
  // why: around one phone the board beside the list has the names, and says how many there are.
  if (isOnePhone) return count === 0 ? "اكتبوا أسماءكم في جوال المدير" : null;
  return count === 0 ? "ننتظر أول واحد يدخل…" : `دخل ${arabicNumber(count)} من ${arabicNumber(settings.seats)}`;
};

// what: the break between segments, and the wait before the first one. Whoever comes in shows at once.
export const TvLobby = () => {
  const view = useView();
  const { people, settings, plan, isOnePhone } = view;
  const crowd = standings(people.filter(({ isGone }) => !isGone));
  const hasSound = useSyncExternalStore(isTouched.subscribe, isTouched.get);
  // why: a browser keeps a page silent until it is touched, and whoever brought the screen up may not know.
  const isWaitingForTouch = !hasSound && !muted.get();
  const isEmpty = crowd.length === 0;
  const count = countFor(crowd.length, view);
  const tagline = isEmpty ? settings.tagline : "وش تبون تلعبون؟ اختاروا، والمدير يبدأها";
  return (
    <Fit>
      <div className={cx(styles.lobby, !isEmpty && styles.choosing)}>
        <div className={styles.top}>
          <Art name="logo" label="ملح اللمّة" className={styles.logo} />
          {settings.title !== DEFAULT_SETTINGS.title && <h1 className={styles.title}>{settings.title}</h1>}
          <p className={cx(styles.tagline, isWaitingForTouch && styles.hint)}>
            {isWaitingForTouch ? "اضغط أي مكان ويشتغل الصوت" : tagline}
          </p>
          {count !== null && <p className={styles.count}>{count}</p>}
        </div>
        {!isEmpty && !isOnePhone && <TvCrowd crowd={crowd} />}
        {plan.rest.length > 0 && (
          <p className={styles.plan}>{`خلطتنا: ${plan.rest.map(segment => SEGMENT_NAME[segment]).join("، ")}`}</p>
        )}
        {!isEmpty && <TvMenu />}
      </div>
    </Fit>
  );
};

import { useSyncExternalStore } from "react";

import { DEFAULT_SETTINGS } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { isTouched, muted } from "#web/sound/cues.ts";
import { standings } from "#web/stage/results/standings.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-lobby.module.css";

const FEW = 10;
const SOME = 18;

const mostInRow = (count: number) => {
  if (count <= FEW) return 5;
  return count <= SOME ? 6 : 8;
};

// why: six people stand as three and three, and not as five and one.
const evenRow = (count: number) => Math.ceil(count / Math.ceil(count / mostInRow(count)));

// what: the break between segments, and the wait before the first one. Whoever comes in shows at once.
export const TvLobby = () => {
  const { people, settings, plan } = useView();
  const crowd = standings(people.filter(({ isGone }) => !isGone));
  const hasSound = useSyncExternalStore(isTouched.subscribe, isTouched.get);
  // why: a browser keeps a page silent until it is touched, and whoever brought the screen up may not know.
  const isWaitingForTouch = !hasSound && !muted.get();
  const hasPoints = crowd.some(({ person }) => person.points > 0);
  return (
    <Fit>
      <div className={cx(styles.lobby, crowd.length > FEW && styles.packed)}>
        <Art name="logo" label="ملح اللمّة" className={styles.logo} />
        {settings.title !== DEFAULT_SETTINGS.title && <h1 className={styles.title}>{settings.title}</h1>}
        <p className={cx(styles.tagline, isWaitingForTouch && styles.hint)}>
          {isWaitingForTouch ? "اضغط أي مكان ويشتغل الصوت" : settings.tagline}
        </p>
        <p className={styles.count}>
          {crowd.length === 0
            ? "ننتظر أول واحد يدخل…"
            : `دخل ${arabicNumber(crowd.length)} من ${arabicNumber(settings.seats)}`}
        </p>
        {plan.rest.length > 0 && (
          <p className={styles.plan}>{`خلطتنا: ${plan.rest.map(segment => SEGMENT_NAME[segment]).join("، ")}`}</p>
        )}
        <ul className={styles.crowd} style={{ "--columns": evenRow(crowd.length) }} aria-label="اللاعبين">
          {crowd.map(({ person: { id, name, face, points, hasPhone, isHere } }) => (
            <li key={id} className={styles.one}>
              <Face face={face} isAway={hasPhone && !isHere} />
              <span className={styles.name}>{name}</span>
              {hasPoints && <span className={styles.points}>{scoreText(points)}</span>}
            </li>
          ))}
        </ul>
      </div>
    </Fit>
  );
};

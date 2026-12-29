import type { Head } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { Burst } from "#web/stage/hunt/burst.tsx";
import type { Outcome } from "#web/stage/hunt/use-hits.ts";
import { PotPopup } from "#web/stage/whack/pot-popup.tsx";
import { nameOf } from "#web/stage/whack/wanted-words.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/whack/pot.module.css";

interface PotProps {
  no: number;
  popup: { place: number; who: Head; launchedAt: number } | null;
  lasts: number;
  outcome: Outcome | null;
  onHit: ((place: number) => void) | undefined;
}

export const Pot = ({ no, popup, lasts, outcome, onHit }: PotProps) => {
  const isHit = outcome !== null;
  const drawing = (
    <span className={styles.body}>
      <Art name="pot-back" className={styles.pot} />
      {popup !== null && (
        <PotPopup
          key={popup.place}
          face={popup.who.face}
          name={nameOf(popup.who)}
          launchedAt={popup.launchedAt}
          lasts={lasts}
          isHit={isHit}
        />
      )}
      <Art name="pot-front" className={cx(styles.pot, styles.front)} />
      {isHit && (
        <>
          <Art name="ladle" className={styles.ladle} />
          <span className={styles.burst}>
            <Burst outcome={outcome} />
          </span>
        </>
      )}
    </span>
  );
  if (onHit === undefined) return <div className={styles.place}>{drawing}</div>;
  const press = () => {
    if (popup !== null && !isHit) onHit(popup.place);
  };
  return (
    <button
      type="button"
      className={cx(styles.place, isHit && styles.struck)}
      aria-label={popup === null || isHit ? `قدر ${arabicNumber(no + 1)} فاضي` : nameOf(popup.who)}
      data-quiet
      onPointerDown={press}
      onClick={({ detail }) => {
        // why: a finger has hit it on its way down, and only a keyboard clicks without one.
        if (detail === 0) press();
      }}
    >
      {drawing}
    </button>
  );
};

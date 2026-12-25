import { useState } from "react";

import { useTable } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/whack/pot-popup.module.css";

interface PotPopupProps {
  face: number;
  name: string;
  launchedAt: number;
  lasts: number;
  isHit: boolean;
}

// what: whoever comes up from a pot, with their name on the front of it for as long as they are there.
export const PotPopup = ({ face, name, launchedAt, lasts, isHit }: PotPopupProps) => {
  const { now } = useTable();
  // why: a phone that opens late finds each face where the others see it.
  const [since] = useState(() => launchedAt - now());
  return (
    <span
      className={styles.popup}
      style={{ "--lasts": `${lasts}ms`, "--since": `${since}ms`, "--letters": name.length }}
    >
      <span className={styles.hole}>
        <span className={cx(styles.face, isHit && styles.hit)}>
          <Art name={`character-${face}`} />
        </span>
      </span>
      {!isHit && (
        <span className={styles.plate}>
          <span className={styles.name}>{name}</span>
        </span>
      )}
    </span>
  );
};

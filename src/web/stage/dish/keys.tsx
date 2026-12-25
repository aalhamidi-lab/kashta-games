import { LETTERS, type DishView } from "#game/index.ts";
import { Key } from "#web/stage/dish/key.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/dish/keys.module.css";

interface KeysProps {
  tries: DishView["tries"];
  picked?: string | null;
  // what: what a press does, or null on a phone that only watches.
  onPick: ((letter: string) => void) | null;
}

export const Keys = ({ tries, picked = null, onPick }: KeysProps) => (
  <div role="group" aria-label="الحروف" className={cx(styles.keys, onPick !== null && styles.live)}>
    {LETTERS.map(letter => (
      <Key
        key={letter}
        letter={letter}
        tries={tries}
        isPicked={letter === picked}
        onPick={onPick === null ? null : () => onPick(letter)}
      />
    ))}
  </div>
);

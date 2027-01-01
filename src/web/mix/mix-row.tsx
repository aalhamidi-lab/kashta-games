import { minutesOf, type Segment } from "#game/index.ts";
import { counted, MINUTES } from "#web/copy/arabic.ts";
import { GROUP_NAME, groupOf, SEGMENT_NAME } from "#web/copy/segments.ts";
import type { Mixing } from "#web/mix/use-mix.ts";
import { Art } from "#web/ui/art.tsx";
import { IconButton } from "#web/ui/icon-button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/mix/mix.module.css";

interface MixRowProps {
  mixing: Mixing;
  segment: Segment;
  place: number;
}

export const MixRow = ({ mixing, segment, place }: MixRowProps) => {
  const { table, moveUp, canSwap, swap, remove, ask } = mixing;
  const name = SEGMENT_NAME[segment];
  return (
    <li className={styles.row} data-segment={segment}>
      <button type="button" className={styles.about} aria-label={`وش هي «${name}»؟`} onClick={() => ask(segment)}>
        <span className={styles.face}>
          <Art name={`segment-${segment}`} className={styles.art} />
          <span className={styles.sign}>
            <Icon name="about" />
          </span>
        </span>
        <span className={styles.words}>
          <strong>{name}</strong>
          <span>
            <span className={styles.whole}>{`${GROUP_NAME[groupOf(segment)]}،`}</span>{" "}
            <span className={styles.whole}>{counted(minutesOf(segment, table), MINUTES)}</span>
          </span>
        </span>
      </button>
      <span className={styles.tools}>
        <IconButton
          icon="up"
          label={`قدّم «${name}»`}
          tone="mist"
          disabled={place === 0 || segment === "closing"}
          onClick={() => moveUp(place)}
        />
        <IconButton
          icon="swap"
          label={`بدّل «${name}»`}
          tone="mist"
          disabled={segment === "closing" || !canSwap(segment)}
          onClick={() => swap(segment)}
        />
        <IconButton icon="close" label={`شيل «${name}»`} tone="mist" onClick={() => remove(segment)} />
      </span>
    </li>
  );
};

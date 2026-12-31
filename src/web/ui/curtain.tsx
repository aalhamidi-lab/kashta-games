import type { Segment } from "#game/index.ts";
import { Art } from "#web/ui/art.tsx";
import { useCurtain } from "#web/ui/use-curtain.ts";

import styles from "#web/ui/curtain.module.css";

// what: lifts off the screen like the lid of a pot whenever the table moves on to another segment.
export const Curtain = ({ segment }: { segment: Segment }) => {
  const { no, isDrawn } = useCurtain(segment);
  if (!isDrawn) return null;
  return (
    <div key={no} className={styles.curtain} aria-hidden="true">
      <Art name={`segment-${segment}`} className={styles.art} />
    </div>
  );
};

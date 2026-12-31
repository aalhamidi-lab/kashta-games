import type { Segment } from "#game/index.ts";
import { LevelChoice } from "#web/host/level-choice.tsx";
import { LEVELED } from "#web/host/levels.ts";
import { nextIn } from "#web/host/planned-step.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/host/again-level.module.css";

// what: the choice again where a round ends, for a host who found it too hard or too easy and is about to start another.
export const AgainLevel = ({ segment }: { segment: Segment }) => {
  const view = useView();
  // why: in a mixed evening another segment comes next, and it asks on its own page.
  if (!view.isHost || !LEVELED.includes(segment) || nextIn(view) !== undefined) return null;
  return (
    <div className={styles.again} data-level>
      <LevelChoice segment={segment} />
    </div>
  );
};

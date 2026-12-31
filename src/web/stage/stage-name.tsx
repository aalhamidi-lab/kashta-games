import type { Segment } from "#game/index.ts";
import { scoringFor } from "#web/copy/points.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/stage.module.css";

interface StageNameProps {
  segment: Segment;
  title?: string;
  isMyTurn?: boolean;
}

// what: what is played, and beside it how much an answer gives.
export const StageName = ({ segment, title = SEGMENT_NAME[segment], isMyTurn = false }: StageNameProps) => {
  const { isSolo } = useTable();
  const { brief } = scoringFor(segment, useView(), isSolo);
  return (
    <div className={styles.names}>
      <h1 className={cx(styles.name, isMyTurn && styles.mine)}>{title}</h1>
      {brief !== "" && <p className={styles.brief}>{brief}</p>}
    </div>
  );
};

import { Scores } from "#web/room/scores.tsx";
import { hasEnded } from "#web/table/has-ended.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/room/standing.module.css";

export const Standing = () => {
  const { stage } = useView();
  if (hasEnded(stage)) return null;
  return (
    <aside className={cx(styles.standing, stage !== null && styles.beside)} aria-label="اللاعبين والنقاط">
      <Scores />
    </aside>
  );
};

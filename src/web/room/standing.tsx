import { Scores } from "#web/room/scores.tsx";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/room/standing.module.css";

export const Standing = () => {
  const { stage } = useView();
  const hasResults = stage?.kind === "closing" || (stage?.kind === "round" && stage.isOver);
  if (hasResults) return null;
  return (
    <aside className={cx(styles.standing, stage !== null && styles.beside)} aria-label="اللاعبين والنقاط">
      <Scores />
    </aside>
  );
};

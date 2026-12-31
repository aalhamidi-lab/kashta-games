import { lapEndHere } from "#web/stage/results/lap-end-here.ts";
import { useView } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/results/lap-done.module.css";

export const LapDone = () => {
  const end = lapEndHere(useView());
  if (end === null) return null;
  return (
    <p className={styles.done} role="status">
      <Icon name="check" />
      <strong>{end.title}</strong>
      {end.late !== null && <span>{end.late}</span>}
    </p>
  );
};

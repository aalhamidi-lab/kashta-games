import { lapEndHere } from "#web/stage/results/lap-end-here.ts";
import { useView } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/tv/tv-lap-done.module.css";

export const TvLapDone = () => {
  const end = lapEndHere(useView());
  if (end === null) return null;
  return (
    <p className={styles.done}>
      <Icon name="check" />
      <strong>{end.title}</strong>
      {end.late !== null && <span>{end.late}</span>}
    </p>
  );
};

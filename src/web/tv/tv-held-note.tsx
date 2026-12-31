import { shortNotes } from "#web/copy/laps.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/tv/tv-side.module.css";

export const TvHeldNote = () =>
  shortNotes(useView()).map(line => (
    <p key={line} className={styles.note}>
      {line}
    </p>
  ));

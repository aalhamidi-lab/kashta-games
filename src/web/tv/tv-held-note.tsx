import { shortExcusedText, shortHeldText } from "#web/copy/laps.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/tv/tv-side.module.css";

export const TvHeldNote = () => {
  const view = useView();
  return (
    <>
      {view.laps.map(lap => (
        <p key={lap.segment} className={styles.note}>
          {shortHeldText(view, lap)}
        </p>
      ))}
      {view.excused.map(away => (
        <p key={away.segment} className={styles.note}>
          {shortExcusedText(view, away)}
        </p>
      ))}
    </>
  );
};

import { useView } from "#web/table/use-table.ts";

import styles from "#web/room/watching-line.module.css";

export const WatchingLine = () => {
  const { isOnePhone, isHost, stage } = useView();
  if (!isOnePhone || isHost || stage === null) return null;
  return <p className={styles.watching}>تتفرج، واللعب من جوال المدير</p>;
};

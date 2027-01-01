import { useView } from "#web/table/use-table.ts";

import styles from "#web/room/watching-line.module.css";

export const WatchingLine = () => {
  const { isOnePhone, isHost, stage, segment } = useView();
  const isResting = stage === null && segment === "idle";
  if (!isOnePhone || isHost || isResting) return null;
  return <p className={styles.watching}>تتفرج، واللعب من جوال المدير</p>;
};

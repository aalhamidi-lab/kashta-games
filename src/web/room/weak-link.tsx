import { useTableState } from "#web/table/use-table.ts";

import styles from "#web/room/game-screen.module.css";

export const WeakLink = () => {
  const { link } = useTableState();
  if (link !== "weak") return null;
  return (
    <p role="status" className={styles.weak}>
      الاتصال ضعيف… مكانك ونقاطك محفوظة
    </p>
  );
};

import { useAct, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/host/people-panel.module.css";

// what: the people whom a host sent out. Their phones stay out until one of the hosts lets them in again.
export const Dismissed = () => {
  const act = useAct();
  const { dismissed } = useView();
  return dismissed.length === 0 ? null : (
    <ul className={styles.list} aria-label="اللي طلّعتهم">
      {dismissed.map(({ id, name }) => (
        <li key={id} className={styles.person}>
          <span className={styles.out}>
            {name}
            <small>الدخول موقوف لين تسمح</small>
          </span>
          <Button size="small" onClick={() => void act({ type: "letBack", person: id })}>
            اسمح بالدخول
          </Button>
        </li>
      ))}
    </ul>
  );
};

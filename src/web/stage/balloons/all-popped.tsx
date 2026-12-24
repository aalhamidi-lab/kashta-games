import type { BalloonsView } from "#game/index.ts";
import { Waiting } from "#web/stage/waiting.tsx";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/balloons/all-popped.module.css";

export const AllPopped = ({ ask }: { ask: BalloonsView }) => (
  <div role="status" className={styles.done}>
    <Art name="mascot-cheer" className={styles.mascot} />
    <p className={styles.title}>فقّعتها كلها!</p>
    <Waiting ask={ask} />
  </div>
);

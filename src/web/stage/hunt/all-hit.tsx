import type { HuntView } from "#game/index.ts";
import { Waiting } from "#web/stage/waiting.tsx";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/hunt/all-hit.module.css";

const TITLE = { balloons: "فقّعتها كلها!", whack: "ما فاتك أحد!" } as const;

export const AllHit = ({ ask }: { ask: HuntView }) => (
  <div role="status" className={styles.done}>
    <Art name="mascot-cheer" className={styles.mascot} />
    <p className={styles.title}>{TITLE[ask.kind]}</p>
    <Waiting ask={ask} />
  </div>
);

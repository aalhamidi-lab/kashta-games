import type { RecallView } from "#game/index.ts";
import { counted, PICTURE_NOUN } from "#web/copy/arabic.ts";
import { Sight } from "#web/stage/recall/sight.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/recall/recall-stage.module.css";

export const RecallLooking = ({ ask }: { ask: RecallView }) => (
  <>
    <p className={styles.order}>{`ركّز في ${counted(ask.count, PICTURE_NOUN)} قبل ما تختفي`}</p>
    <div className={cx(styles.grid, styles.looked)}>
      {ask.looked.map(item => (
        <Sight key={item} item={item} disabled />
      ))}
    </div>
  </>
);

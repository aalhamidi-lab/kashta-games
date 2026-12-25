import type { RecallView } from "#game/index.ts";
import { counted } from "#web/copy/arabic.ts";
import { Sight } from "#web/stage/recall/sight.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/recall/recall-stage.module.css";

const PICTURES = { one: "صورة", two: "صورتين", few: "صور", many: "صورة" };

export const RecallLooking = ({ ask }: { ask: RecallView }) => (
  <>
    <p className={styles.order}>{`ركّز في ${counted(ask.count, PICTURES)} قبل ما تختفي`}</p>
    <div className={cx(styles.grid, styles.looked)}>
      {ask.looked.map(item => (
        <Sight key={item} item={item} disabled />
      ))}
    </div>
  </>
);

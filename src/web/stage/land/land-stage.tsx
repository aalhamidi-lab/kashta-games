import type { LandView } from "#game/index.ts";
import { shapeOf } from "#web/stage/land/shape-of.ts";
import { Arrange } from "#web/stage/line/arrange.tsx";
import { Tiles } from "#web/stage/line/tiles.tsx";
import { numbered } from "#web/stage/line/use-arrange.ts";
import { useMe } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/land/land-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = ({ isMineRight }: LandView) => {
  if (isMineRight === null) return "";
  return isMineRight ? "صح عليك! وبنشوف إذا سبقك أحد" : "ما ضبط الترتيب، ننتظر الباقين";
};

export const LandStage = ({ ask }: { ask: LandView }) => {
  const me = useMe();
  const { tiles, hint, lengths, place, isClosing, isMineRight } = ask;
  if (place !== null) {
    return (
      <div data-answer="" className={cx(stage.card, stage.answer)}>
        <p className={styles.place}>{place}</p>
        <p className={styles.hint}>{hint}</p>
      </div>
    );
  }
  return (
    <>
      <div className={stage.card}>
        <p className={styles.hint}>{hint}</p>
        <p className={styles.shape}>{shapeOf(lengths)}</p>
      </div>
      {me === null ? (
        <Tiles tiles={numbered(tiles)} label="حروف المكان" />
      ) : (
        <Arrange ask={ask} isLocked={isClosing || isMineRight !== null} empty="اضغط الحروف بالترتيب" pieces="الحروف" />
      )}
      <p className={stage.status}>{me === null ? "" : statusOf(ask)}</p>
    </>
  );
};

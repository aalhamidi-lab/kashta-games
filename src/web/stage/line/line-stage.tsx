import type { LineView } from "#game/index.ts";
import { Arrange } from "#web/stage/line/arrange.tsx";
import { Tiles } from "#web/stage/line/tiles.tsx";
import { numbered } from "#web/stage/line/use-arrange.ts";
import { useMe } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/line/line-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = ({ isMineRight }: LineView) => {
  if (isMineRight === null) return "";
  return isMineRight ? "صح عليك! وبنشوف إذا سبقك أحد" : "ما ضبط الترتيب، ننتظر الباقين";
};

export const LineStage = ({ ask }: { ask: LineView }) => {
  const me = useMe();
  const { tiles, poet, halves, isClosing, isMineRight } = ask;
  if (halves !== null) {
    return (
      <div data-answer="" className={cx(stage.card, stage.answer)}>
        <p className={styles.verse}>
          <span>{halves[0]}</span> <span>{halves[1]}</span>
        </p>
        {poet !== "" && <p className={styles.poet}>{poet}</p>}
      </div>
    );
  }
  return (
    <>
      {me === null ? (
        <Tiles tiles={numbered(tiles)} />
      ) : (
        <Arrange ask={ask} isLocked={isClosing || isMineRight !== null} />
      )}
      <p className={stage.status}>{me === null ? "" : statusOf(ask)}</p>
    </>
  );
};

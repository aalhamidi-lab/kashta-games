import type { LineView } from "#game/index.ts";
import { HandAwards } from "#web/stage/hand-awards.tsx";
import { Arrange } from "#web/stage/line/arrange.tsx";
import { Tiles } from "#web/stage/line/tiles.tsx";
import { numbered } from "#web/stage/line/use-arrange.ts";
import { Verdict } from "#web/stage/verdict.tsx";
import { Waiting } from "#web/stage/waiting.tsx";
import { useMe } from "#web/table/use-table.ts";

import styles from "#web/stage/line/line-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = ({ isClosing, isMineRight }: LineView) => {
  if (isMineRight === true) return "صح عليك! ننتظر الباقين";
  if (isMineRight === false) return "ما ضبط الترتيب، ننتظر الباقين";
  return isClosing ? "سبقوك هالمرة" : "";
};

export const LineStage = ({ ask }: { ask: LineView }) => {
  const me = useMe();
  const { tiles, poet, halves, isRevealed, isClosing, isMineRight } = ask;
  if (halves !== null) {
    return (
      <>
        <div className={stage.card}>
          <p className={styles.verse}>
            {halves[0]}
            <br />
            {halves[1]}
          </p>
          {poet !== "" && <p className={styles.poet}>{poet}</p>}
        </div>
        <HandAwards />
        {isRevealed && <Verdict ask={ask} segment="line" />}
      </>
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
      <HandAwards />
      <Waiting ask={ask} />
    </>
  );
};

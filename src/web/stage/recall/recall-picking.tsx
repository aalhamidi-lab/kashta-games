import type { RecallView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { lookOf } from "#web/stage/recall/recall-look.ts";
import { Sight } from "#web/stage/recall/sight.tsx";
import { useRecall } from "#web/stage/recall/use-recall.ts";
import { useMe } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/recall/recall-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = (ask: RecallView, chosen: number) => {
  if (ask.mine !== null) return "وصلت اختياراتك، ننتظر الباقين";
  return `اخترت ${arabicNumber(chosen)}، والصور اللي طلعت ${arabicNumber(ask.count)}`;
};

// why: whoever picked nothing compares nothing, and a host with names to press needs the height.
const isLeftOut = ({ isRevealed, mine, seen }: RecallView, option: number) =>
  isRevealed && mine === null && seen?.includes(option) === false;

export const RecallPicking = ({ ask }: { ask: RecallView }) => {
  const me = useMe();
  const { chosen, toggle, confirm, isSending } = useRecall(ask);
  const isLocked = me === null || ask.mine !== null || ask.isClosing || ask.isRevealed;
  const marked = ask.isRevealed ? null : (ask.mine ?? chosen);
  return (
    <>
      <p className={styles.order}>{ask.isRevealed ? "هذي اللي طلعت" : `طلعت ${arabicNumber(ask.count)} صور، وشهي؟`}</p>
      <div className={styles.grid} role="group" aria-label="الصور">
        {ask.options.map((item, option) =>
          isLeftOut(ask, option) ? null : (
            <Sight
              key={item}
              item={item}
              look={lookOf(ask, marked, option)}
              disabled={isLocked}
              aria-pressed={marked?.includes(option) ?? false}
              onClick={() => toggle(option)}
            />
          )
        )}
      </div>
      {!isLocked && (
        <Button
          className={styles.confirm}
          tone="ink"
          size="big"
          isWide
          disabled={isSending || chosen.length === 0}
          onClick={() => void confirm()}
        >
          تأكيد
        </Button>
      )}
      {me !== null && !ask.isRevealed && <p className={stage.status}>{statusOf(ask, chosen.length)}</p>}
    </>
  );
};

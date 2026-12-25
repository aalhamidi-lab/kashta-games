import type { RecallView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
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

export const RecallPicking = ({ ask }: { ask: RecallView }) => {
  const me = useMe();
  const { chosen, toggle, confirm, isSending } = useRecall(ask);
  const isLocked = me === null || ask.mine !== null || ask.isClosing || ask.isRevealed;
  const marked = ask.isRevealed ? null : (ask.mine ?? chosen);
  return (
    <>
      <p className={styles.order}>{ask.isRevealed ? "هذي اللي طلعت" : "وش الصور اللي شفتها؟"}</p>
      <div className={styles.grid} role="group" aria-label="الصور">
        {ask.options.map((item, option) => (
          <Sight
            key={item}
            item={item}
            look={lookOf(ask, marked, option)}
            disabled={isLocked}
            aria-pressed={marked?.includes(option) ?? false}
            onClick={() => toggle(option)}
          />
        ))}
      </div>
      {!isLocked && (
        <Button tone="ink" size="big" isWide disabled={isSending || chosen.length === 0} onClick={() => void confirm()}>
          تأكيد
        </Button>
      )}
      {me !== null && !ask.isRevealed && <p className={stage.status}>{statusOf(ask, chosen.length)}</p>}
      {ask.points !== null && <p className={stage.status}>{`لك ${counted(ask.points, POINTS)} من هذي`}</p>}
    </>
  );
};

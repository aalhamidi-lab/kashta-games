import type { LineView } from "#game/index.ts";
import { Tiles } from "#web/stage/line/tiles.tsx";
import { useArrange } from "#web/stage/line/use-arrange.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/line/line-stage.module.css";

interface ArrangeProps {
  ask: Pick<LineView, "id" | "tiles">;
  isLocked: boolean;
  // why: the same tray puts the words of a line in order, and the letters of a place.
  empty?: string;
  pieces?: string;
}

export const Arrange = ({
  ask,
  isLocked,
  empty = "رتّب بيت الشعر: اضغط كلماته بالترتيب",
  pieces = "الكلمات",
}: ArrangeProps) => {
  const { pool, chosen, add, takeBack, confirm, isReady } = useArrange(ask);
  if (isLocked) return <Tiles tiles={[...chosen, ...pool]} />;
  return (
    <>
      <div className={styles.tray} role="group" aria-label="ترتيبك">
        {chosen.length === 0 && <p className={styles.empty}>{empty}</p>}
        {chosen.map(({ word, tile }) => (
          <Button key={tile} tone="sun" className={styles.tile} onClick={() => takeBack(tile)}>
            {word}
          </Button>
        ))}
      </div>
      <div className={styles.pool} role="group" aria-label={pieces}>
        {pool.map(({ word, tile }) => (
          <Button key={tile} className={styles.tile} onClick={() => add(tile)}>
            {word}
          </Button>
        ))}
      </div>
      {pool.length === 0 && (
        <Button
          className={styles.confirm}
          tone="ink"
          size="big"
          isWide
          disabled={!isReady}
          onClick={() => void confirm()}
        >
          تأكيد الترتيب
        </Button>
      )}
    </>
  );
};

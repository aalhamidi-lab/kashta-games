import type { SameView } from "#game/index.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/same/same-stage.module.css";

interface SameButtonsProps {
  ask: SameView;
  isMe: boolean | null;
  onSay: (isSame: boolean) => void;
}

export const SameButtons = ({ ask: { isRevealed, isClosing }, isMe, onSay }: SameButtonsProps) => {
  const isOver = isMe !== null || isRevealed || isClosing;
  return (
    <div className={styles.buttons}>
      <Button
        tone="sun"
        size="big"
        className={cx(isMe === true && styles.chosen)}
        disabled={isOver}
        onClick={() => onSay(true)}
      >
        أنا بعد!
      </Button>
      <Button size="big" className={cx(isMe === false && styles.chosen)} disabled={isOver} onClick={() => onSay(false)}>
        مو أنا
      </Button>
    </div>
  );
};

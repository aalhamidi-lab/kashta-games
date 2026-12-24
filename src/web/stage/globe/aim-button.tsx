import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/globe/globe-stage.module.css";

interface AimButtonProps {
  isAimed: boolean;
  isSent: boolean;
  isOff: boolean;
  onSend: () => void;
}

// why: it is there from the start, so that the globe keeps its size when a country is pressed.
export const AimButton = ({ isAimed, isSent, isOff, onSend }: AimButtonProps) => {
  if (isSent) {
    return (
      <Button tone="ink" size="big" isWide className={styles.aim} disabled>
        <Icon name="check" />
        وصل جوابك
      </Button>
    );
  }
  return (
    <Button tone="ink" size="big" isWide className={styles.aim} disabled={!isAimed || isOff} onClick={onSend}>
      {isAimed ? "هذي هي" : "لفّ الكرة واضغط الدولة"}
    </Button>
  );
};

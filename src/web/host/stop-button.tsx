import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { useConfirm } from "#web/ui/use-confirm.ts";

import styles from "#web/host/dock.module.css";

interface StopButtonProps {
  // why: where a lap would be cut, the sheet that opens does the asking.
  isAsked: boolean;
  onStop: () => void;
}

export const StopButton = ({ isAsked, onStop }: StopButtonProps) => {
  const { isAsking, press } = useConfirm(onStop);
  return (
    <button type="button" className={cx(styles.side, isAsking && styles.asking)} onClick={isAsked ? press : onStop}>
      <Icon name="stop" />
      {isAsking ? "أكيد؟" : "أوقف"}
    </button>
  );
};

import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { useConfirm } from "#web/ui/use-confirm.ts";

import styles from "#web/host/dock.module.css";

export const StopButton = ({ onStop }: { onStop: () => void }) => {
  const { isAsking, press } = useConfirm(onStop);
  return (
    <button type="button" className={cx(styles.side, isAsking && styles.asking)} onClick={press}>
      <Icon name="stop" />
      {isAsking ? "أكيد؟" : "أوقف"}
    </button>
  );
};

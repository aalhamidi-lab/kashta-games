import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { useFullScreen } from "#web/ui/use-full-screen.ts";

import styles from "#web/ui/full-screen-icon.module.css";

interface FullScreenIconProps {
  // what: the television has a board in its corner, and the one with the way in starts lower than the one with the names.
  board?: "names" | "way-in";
  isResting?: boolean;
}

export const FullScreenIcon = ({ board, isResting = false }: FullScreenIconProps) => {
  const isScreen = board !== undefined;
  const { canFill, isFilled, toggle } = useFullScreen({ isSideways: isScreen });
  if (!canFill) return null;
  return (
    <button
      type="button"
      className={cx(
        styles.button,
        isScreen && styles.screen,
        board === "way-in" && styles.low,
        isFilled && isResting && styles.away
      )}
      aria-label={isFilled ? "صغّر الشاشة" : "املأ الشاشة"}
      onClick={toggle}
    >
      <Icon name={isFilled ? "shrink" : "grow"} />
    </button>
  );
};

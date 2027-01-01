import { PENS } from "#web/stage/sketch/ink-paths.ts";
import type { usePen } from "#web/stage/sketch/use-pen.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/sketch/pen-tools.module.css";

type PenToolsProps = Omit<ReturnType<typeof usePen>, "pen">;

export const PenTools = ({ color, setColor, size, setSize, isEmpty, mayUndo, undo, clear }: PenToolsProps) => (
  <div className={styles.tools} role="group" aria-label="أدوات الرسم">
    {PENS.map(({ name, color: ink }, place) => (
      <button
        key={name}
        type="button"
        className={styles.pen}
        style={{ "--pen": ink }}
        aria-label={name}
        aria-pressed={place === color}
        onClick={() => setColor(place)}
      />
    ))}
    <button
      type="button"
      className={styles.size}
      data-size={size}
      aria-label="خط عريض"
      aria-pressed={size > 0}
      onClick={() => setSize(size > 0 ? 0 : 1)}
    />
    <button type="button" className={styles.mend} aria-label="تراجع" disabled={!mayUndo} onClick={undo}>
      <Icon name="undo" />
    </button>
    <button type="button" className={styles.mend} aria-label="امسح الكل" disabled={isEmpty} onClick={clear}>
      <Icon name="remove" />
    </button>
  </div>
);

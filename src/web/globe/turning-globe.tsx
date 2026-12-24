import type { ReactNode } from "react";

import { useLiveGlobe, type GlobeUse } from "#web/globe/use-live-globe.ts";
import type { World } from "#web/globe/world.ts";
import { cx } from "#web/ui/cx.ts";
import { IconButton } from "#web/ui/icon-button.tsx";

import styles from "#web/globe/globe.module.css";

const CLOSER = 1.9;

interface TurningGlobeProps extends GlobeUse {
  world: World;
  children?: ReactNode;
}

export const TurningGlobe = ({ world, children, ...use }: TurningGlobeProps) => {
  const { canvasRef, boardRef, step } = useLiveGlobe(world, use);
  const { goal, isFar = false } = use;
  return (
    <div ref={boardRef} className={styles.board}>
      <canvas
        ref={canvasRef}
        className={cx(styles.canvas, isFar && styles.far)}
        tabIndex={isFar ? -1 : 0}
        role="img"
        aria-label="الكرة الأرضية"
      />
      {children}
      {!isFar && goal === null && (
        <div className={styles.zoom}>
          <IconButton icon="plus" label="قرّب" onClick={() => step(CLOSER)} />
          <IconButton icon="minus" label="أبعد" onClick={() => step(1 / CLOSER)} />
        </div>
      )}
    </div>
  );
};

import type { ReactNode } from "react";

import { TurningGlobe } from "#web/globe/turning-globe.tsx";
import type { GlobeUse } from "#web/globe/use-live-globe.ts";
import { useWorld } from "#web/globe/use-world.ts";

import styles from "#web/globe/globe.module.css";

interface GlobeProps extends GlobeUse {
  children?: ReactNode;
}

export const Globe = ({ children, ...use }: GlobeProps) => {
  const world = useWorld();
  return (
    <div className={styles.globe}>
      {world === null ? (
        <p className={styles.wait}>الكرة الأرضية جاية…</p>
      ) : (
        <TurningGlobe world={world} {...use}>
          {children}
        </TurningGlobe>
      )}
    </div>
  );
};

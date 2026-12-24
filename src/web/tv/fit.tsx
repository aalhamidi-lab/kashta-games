import type { ReactNode } from "react";

import { useFit } from "#web/tv/use-fit.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv.module.css";

interface FitProps {
  children: ReactNode;
  isFromTop?: boolean;
}

export const Fit = ({ children, isFromTop = false }: FitProps) => {
  const { boxRef, contentRef } = useFit();
  return (
    <div ref={boxRef} className={cx(styles.fit, isFromTop && styles.fromTop)}>
      <div ref={contentRef} className={cx(styles.fitted, styles.sizes)}>
        {children}
      </div>
    </div>
  );
};

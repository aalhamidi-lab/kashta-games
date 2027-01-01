import type { PointerEventHandler } from "react";

import { PAPER } from "#protocol/ink.ts";
import { InkStroke } from "#web/stage/sketch/ink-stroke.tsx";
import { useInk } from "#web/stage/sketch/use-ink.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/sketch/paper.module.css";

interface PaperProps {
  paper: string;
  label: string;
  pen?: {
    onPointerDown: PointerEventHandler<SVGSVGElement>;
    onPointerMove: PointerEventHandler<SVGSVGElement>;
    onPointerUp: PointerEventHandler<SVGSVGElement>;
    onPointerCancel: PointerEventHandler<SVGSVGElement>;
  };
}

export const Paper = ({ paper, label, pen }: PaperProps) => {
  const lines = useInk(paper);
  const numbered = lines.map((line, no) => ({ line, key: `${paper} ${no}` }));
  return (
    <svg
      className={cx(styles.paper, pen !== undefined && styles.drawn)}
      viewBox={`0 0 ${PAPER.width} ${PAPER.height}`}
      role="img"
      aria-label={label}
      data-lines={lines.length}
      {...pen}
    >
      {numbered.map(({ line, key }) => (
        <InkStroke key={key} line={line} />
      ))}
    </svg>
  );
};

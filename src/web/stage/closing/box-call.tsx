import type { RefObject } from "react";

import { Icon } from "#web/ui/icon.tsx";
import { useIsUnder } from "#web/ui/use-is-under.ts";

import styles from "#web/stage/closing/prize-boxes.module.css";

interface BoxCallProps {
  text: string;
  canChoose: boolean;
  rowRef: RefObject<HTMLDivElement | null>;
}

// why: on a small phone the ten marks come first, and whoever is to choose a box would not know where the boxes are.
export const BoxCall = ({ text, canChoose, rowRef }: BoxCallProps) => {
  const isUnder = useIsUnder(rowRef);
  if (!canChoose) return <p className={styles.call}>{text}</p>;
  if (!isUnder) return <p className={styles.choose}>{text}</p>;
  return (
    <button
      type="button"
      className={styles.choose}
      onClick={() => rowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })}
    >
      {text}
      <Icon name="down" />
    </button>
  );
};

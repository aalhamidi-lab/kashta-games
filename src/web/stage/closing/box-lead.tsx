import type { RefObject } from "react";

import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/closing/prize-boxes.module.css";

interface BoxLeadProps {
  text: string;
  rowRef: RefObject<HTMLDivElement | null>;
}

// why: on a small phone the ten marks come first, and whoever is to choose a box would not know where the boxes are.
export const BoxLead = ({ text, rowRef }: BoxLeadProps) => (
  <button
    type="button"
    className={styles.choose}
    onClick={() => rowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })}
  >
    {text}
    <Icon name="down" />
  </button>
);

import type { ComponentProps } from "react";

import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/recall/sight.module.css";

// what: the picture and the name of one thing, as the bank writes them together: «⛺ خيمة».
export const partsOf = (item: string) => {
  const [picture = "", ...name] = item.split(" ");
  return { picture, name: name.join(" ") };
};

interface SightProps extends ComponentProps<"button"> {
  item: string;
  look?: "chosen" | "right" | "wrong" | "missed" | null;
}

export const Sight = ({ item, look = null, className, ...rest }: SightProps) => {
  const { picture, name } = partsOf(item);
  return (
    <button {...rest} type="button" className={cx(styles.sight, look !== null && styles[look], className)}>
      <span className={styles.picture} aria-hidden="true">
        {picture}
      </span>
      <span className={styles.name}>{name}</span>
    </button>
  );
};

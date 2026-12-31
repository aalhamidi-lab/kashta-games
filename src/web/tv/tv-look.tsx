import type { Segment } from "#game/index.ts";
import { lookOf } from "#web/looks/look-of.ts";

import styles from "#web/tv/tv-intro.module.css";

export const TvLook = ({ segment }: { segment: Segment }) => {
  const look = lookOf(segment);
  if (look === null) return null;
  return (
    <figure className={styles.look}>
      <img src={look} width={390} height={600} alt="" />
      <figcaption>كذا تطلع لكم</figcaption>
    </figure>
  );
};

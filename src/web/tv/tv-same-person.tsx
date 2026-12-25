import type { PersonView } from "#game/index.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-same.module.css";

export const TvSamePerson = ({ person: { name, face }, isUp }: { person: PersonView; isUp: boolean }) => (
  <li className={cx(styles.person, isUp && styles.up)}>
    <Face face={face} />
    <span className={styles.name}>{name}</span>
  </li>
);

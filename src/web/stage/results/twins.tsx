import type { PersonView } from "#game/index.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/results/twins.module.css";

export const Twins = ({ people }: { people: PersonView[] }) => (
  <span className={cx(styles.twins, people.length > 2 && styles.many)}>
    {people.map(({ id, face }) => (
      <Face key={id} face={face} />
    ))}
  </span>
);

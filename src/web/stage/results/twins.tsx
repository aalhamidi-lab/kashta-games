import type { PersonView } from "#game/index.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/results/twins.module.css";

export const Twins = ({ people }: { people: PersonView[] }) => (
  <span className={styles.twins}>
    {people.map(({ id, face }) => (
      <Face key={id} face={face} />
    ))}
  </span>
);

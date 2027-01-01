import type { SketchView } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/sketch/sketch.module.css";

// what: the latest guesses that were not it, the newest first.
export const SketchTries = ({ tries }: Pick<SketchView, "tries">) => {
  const { people } = useView();
  if (tries.length === 0) return null;
  return (
    <ul className={styles.tries} aria-label="محاولات الربع">
      {tries
        .map(({ id, person, text }) => (
          <li key={id}>
            <b>{text}</b>
            <span>{nameOf(people, person)}</span>
          </li>
        ))
        .reverse()}
    </ul>
  );
};

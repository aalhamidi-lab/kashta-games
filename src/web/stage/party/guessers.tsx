import type { PersonView } from "#game/index.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/guessers.module.css";

// why: with more than eight the buttons under the names would fall below the edge of most phones.
const FEW = 8;

interface GuessersProps {
  people: PersonView[];
  onGot: (person: string) => void;
}

export const Guessers = ({ people, onGot }: GuessersProps) => (
  <div className={cx(styles.guessers, people.length > FEW && styles.many)} role="group" aria-label="مين عرفها أول؟">
    <p className={styles.title}>مين عرفها أول؟</p>
    {people.map(({ id, name, face }) => (
      <button key={id} type="button" className={styles.one} onClick={() => onGot(id)}>
        <Face face={face} />
        <span className={styles.name}>{name}</span>
      </button>
    ))}
  </div>
);

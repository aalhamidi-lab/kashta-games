import type { PersonView } from "#game/index.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/guessers.module.css";

interface GuessersProps {
  people: PersonView[];
  onGot: (person: string) => void;
}

export const Guessers = ({ people, onGot }: GuessersProps) => (
  <div className={styles.guessers} role="group" aria-label="مين عرفها أول؟">
    <p className={styles.title}>مين عرفها أول؟</p>
    {people.map(({ id, name, face }) => (
      <button key={id} type="button" className={styles.one} onClick={() => onGot(id)}>
        <Face face={face} />
        <span className={styles.name}>{name}</span>
      </button>
    ))}
  </div>
);

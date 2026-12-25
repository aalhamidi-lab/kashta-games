import type { PersonView } from "#game/index.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/same/same-crowd.module.css";

interface SamePersonProps {
  person: PersonView;
  isUp: boolean;
  onRaise: ((person: string) => void) | undefined;
}

export const SamePerson = ({ person: { id, name, face }, isUp, onRaise }: SamePersonProps) => {
  const look = cx(styles.person, isUp && styles.up, onRaise !== undefined && styles.byHand);
  const inside = (
    <>
      <span className={styles.face}>
        <Face face={face} />
        {isUp && (
          <span className={styles.mark}>
            <Icon name="check" />
          </span>
        )}
      </span>
      <span className={styles.name}>{name}</span>
    </>
  );
  return onRaise === undefined ? (
    <span className={look}>{inside}</span>
  ) : (
    <button type="button" className={look} aria-pressed={isUp} onClick={() => onRaise(id)}>
      {inside}
    </button>
  );
};

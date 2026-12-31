import { arabicNumber } from "#web/copy/arabic.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/results/score-label.module.css";

const noteFor = (isMe: boolean, isHost: boolean) => {
  if (isMe) return isHost ? "أنت، وأنت المدير" : "أنت";
  return isHost ? "المدير" : "";
};

// what: who is at the table before anyone has points.
export const PeopleLabel = () => {
  const { people, settings, me } = useView();
  const seated = people.filter(({ isGone }) => !isGone);
  return (
    <section className={styles.label}>
      <h2 className={styles.title}>اللاعبين</h2>
      <p className={styles.sub}>{`${arabicNumber(seated.length)} من ${arabicNumber(settings.seats)}`}</p>
      <ul>
        {seated.map(({ id, name, face, hasPhone, isHere, isHost }, turn) => (
          <li key={id} className={styles.row} style={{ "--turn": turn }}>
            <Face face={face} isAway={hasPhone && !isHere} />
            <span className={styles.name}>
              {name}
              <small>{noteFor(id === me, isHost)}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

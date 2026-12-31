import { arabicNumber, counted, PLAYERS, scoreText } from "#web/copy/arabic.ts";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { useUnveiledPeople } from "#web/stage/party/use-unveiled.ts";
import { hidesFaces } from "#web/stage/plain-faces.ts";
import { standings } from "#web/stage/results/standings.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { PersonMark } from "#web/ui/person-mark.tsx";

import styles from "#web/tv/tv-side.module.css";

const MOST_ROWS = 8;

export const TvStanding = () => {
  const view = useView();
  const { stage } = view;
  const people = useUnveiledPeople(view);
  const isCalling = useCalling() !== null;
  const isPlain = hidesFaces(stage);
  const all = standings(people.filter(({ isGone }) => !isGone));
  const hasPoints = all.some(({ person }) => person.points > 0);
  const shown = all.length > MOST_ROWS ? all.slice(0, MOST_ROWS - 1) : all;
  const rest = all.length - shown.length;
  return (
    <section className={styles.standing}>
      <h2 className={styles.title}>{hasPoints ? "النقاط" : "اللاعبين"}</h2>
      <Fit isFromTop>
        <ol className={cx(isCalling && styles.held)}>
          {shown.map(({ person: { id, name, face, points, hasPhone, isHere }, place }) => (
            <li key={id} className={styles.row}>
              {hasPoints && place !== null && <span className={styles.place}>{arabicNumber(place)}</span>}
              <span className={styles.face}>
                {hasPoints && place === 1 && <Art name="crown" className={styles.crown} />}
                <PersonMark name={name} face={face} isPlain={isPlain} isAway={hasPhone && !isHere} />
              </span>
              <span className={styles.name}>{name}</span>
              {hasPoints && <span className={styles.points}>{scoreText(points)}</span>}
            </li>
          ))}
          {rest > 0 && <li className={styles.rest}>{`و${counted(rest, PLAYERS)} غيرهم`}</li>}
        </ol>
      </Fit>
    </section>
  );
};

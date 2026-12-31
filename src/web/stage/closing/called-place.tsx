import { placeWords } from "#web/copy/closing.ts";
import { podiumOf } from "#web/poster/podium.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/closing/called-place.module.css";

const MOST_FACES = 3;

// what: who came third, and then second. While the drum rolls for the first, nobody is named.
export const CalledPlace = ({ place }: { place: number }) => {
  const { people } = useView();
  const step = podiumOf(people).find(one => one.place === place);
  const { caption, title, detail } = placeWords(place, step);
  return (
    <div
      key={place}
      className={cx(styles.called, step !== undefined && place !== 1 && step.people.length > 1 && styles.many)}
      role="status"
    >
      {place === 1 || step === undefined ? (
        <Art name="crown" className={styles.crown} />
      ) : (
        <div className={styles.faces}>
          {step.people.slice(0, MOST_FACES).map(({ id, face }) => (
            <Face key={id} face={face} />
          ))}
        </div>
      )}
      <div className={styles.words}>
        <p className={styles.caption}>{caption}</p>
        <p className={styles.name}>{title}</p>
        {detail !== "" && <p className={styles.caption}>{detail}</p>}
      </div>
    </div>
  );
};

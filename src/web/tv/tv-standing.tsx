import { counted, PLAYERS } from "#web/copy/arabic.ts";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { useUnveiledPeople } from "#web/stage/party/use-unveiled.ts";
import { hidesFaces } from "#web/stage/plain-faces.ts";
import { HeldNote } from "#web/stage/results/held-note.tsx";
import { standings } from "#web/stage/results/standings.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvStandingRow } from "#web/tv/tv-standing-row.tsx";
import { cx } from "#web/ui/cx.ts";
import { useSlide } from "#web/ui/use-slide.ts";

import styles from "#web/tv/tv-side.module.css";

const MOST_ROWS = 8;

export const TvStanding = () => {
  const { stage } = useView();
  const people = useUnveiledPeople();
  const list = useSlide();
  const isCalling = useCalling() !== null;
  const isPlain = hidesFaces(stage);
  const all = standings(people.filter(({ isGone }) => !isGone));
  const hasPoints = all.some(({ person }) => person.points > 0 || person.held > 0);
  const shown = all.length > MOST_ROWS ? all.slice(0, MOST_ROWS - 1) : all;
  const rest = all.length - shown.length;
  return (
    <section className={styles.standing}>
      <h2 className={styles.title}>{hasPoints ? "النقاط" : "اللاعبين"}</h2>
      <Fit isFromTop>
        <ol ref={list} className={cx(isCalling && styles.held)}>
          {shown.map(standing => (
            <TvStandingRow key={standing.person.id} standing={standing} hasPoints={hasPoints} isPlain={isPlain} />
          ))}
          {rest > 0 && <li className={styles.rest}>{`و${counted(rest, PLAYERS)} غيرهم`}</li>}
        </ol>
        <HeldNote className={styles.note} />
      </Fit>
    </section>
  );
};

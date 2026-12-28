import type { OutsiderView } from "#game/index.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvFaces } from "#web/tv/tv-faces.tsx";

import styles from "#web/tv/tv-party.module.css";

// what: everyone does something in secret, and the television shows who is done.
export const TvGather = ({ game, isVoting }: { game: OutsiderView; isVoting: boolean }) => {
  const { people } = useView();
  const isOnePhone = useIsOnePhone();
  const done = isVoting ? game.voted : game.seen;
  const waited = people.filter(({ id, isGone }) => !isGone && game.order.includes(id));
  const own = isOnePhone ? "الجوال يلفّ عليكم" : "كل واحد من جواله";
  return (
    <>
      <Fit>
        <div className={styles.card}>
          <h2 className={styles.big}>{isVoting ? "مين برا السالفة؟" : `السالفة عن: ${game.topic}`}</h2>
          <p className={styles.hint}>{`${own}، ${isVoting ? "وصوّتوا بالسر" : "وواحد منكم برا"}`}</p>
        </div>
      </Fit>
      <TvFaces
        label={isVoting ? "اللي صوّتوا" : "اللي شافوا كلمتهم"}
        people={waited.map(({ id, name, face }) => ({ id, name, face, isDone: done.includes(id) }))}
      />
    </>
  );
};

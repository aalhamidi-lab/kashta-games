import type { Titles } from "#game/index.ts";
import { BLESSING, titlesCount } from "#web/copy/titles.ts";
import { TitleCall } from "#web/stage/titles/title-call.tsx";
import { TitleList } from "#web/stage/titles/title-list.tsx";
import { useTitles } from "#web/stage/titles/use-titles.ts";
import { Grains } from "#web/ui/grains.tsx";

import styles from "#web/stage/titles/titles-stage.module.css";

export const TitlesStage = ({ titles }: { titles: Titles }) => {
  const { count, now, before, all } = useTitles(titles);
  return (
    <section className={styles.titles}>
      {titles.isOut && <Grains kind="rain" />}
      {now === undefined ? (
        <>
          <h1 className={styles.heading}>ألقاب اللمّة</h1>
          <p className={styles.blessing}>{BLESSING}</p>
          <TitleList titles={all} label="ألقاب الليلة" />
        </>
      ) : (
        <>
          <p className={styles.count}>{titlesCount(count, titles.given.length)}</p>
          <TitleCall key={now.person} titled={now} />
          {before.length > 0 && <TitleList titles={before} label="ألقاب طلعت" />}
        </>
      )}
    </section>
  );
};

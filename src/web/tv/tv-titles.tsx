import type { Titles } from "#game/index.ts";
import { BLESSING, titlesCount } from "#web/copy/titles.ts";
import { TitleCall } from "#web/stage/titles/title-call.tsx";
import { TitleList } from "#web/stage/titles/title-list.tsx";
import { useTitles } from "#web/stage/titles/use-titles.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";

import styles from "#web/tv/tv-titles.module.css";

const FEW = 4;

export const TvTitles = ({ titles }: { titles: Titles }) => {
  const { count, now, all } = useTitles(titles);
  const total = titles.given.length;
  return (
    <>
      {titles.isOut && <Grains kind="rain" />}
      <TvHead segment="titles" note={titles.isOut ? false : titlesCount(count, total)} clock={null} />
      <Fit>
        <div className={cx(styles.titles, total > FEW && styles.many)}>
          {now === undefined ? (
            <>
              <p className={styles.blessing}>{BLESSING}</p>
              <TitleList titles={all} label="ألقاب الليلة" />
            </>
          ) : (
            <TitleCall key={now.person} titled={now} />
          )}
        </div>
      </Fit>
    </>
  );
};

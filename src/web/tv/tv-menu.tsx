import { markText } from "#web/copy/laps.ts";
import { GROUP_NAME, groupsWithout, SEGMENT_NAME } from "#web/copy/segments.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/tv/tv-menu.module.css";

// why: only the host has the list on their phone, and the whole room wants to see what there is to choose from.
export const TvMenu = () => {
  const { removed, laps } = useView();
  return (
    <div className={styles.menu}>
      {groupsWithout(removed).map(({ group, segments }) => (
        <section key={group} className={styles.group} data-group={group}>
          <h2 className={styles.title}>{GROUP_NAME[group]}</h2>
          <ul className={styles.list} aria-label={GROUP_NAME[group]}>
            {segments.map(segment => {
              const lap = laps.find(one => one.segment === segment);
              return (
                <li key={segment} className={styles.one}>
                  <Art name={`segment-${segment}`} className={styles.art} />
                  <span className={styles.name}>{SEGMENT_NAME[segment]}</span>
                  {lap !== undefined && <span className={styles.left}>{markText(lap)}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};

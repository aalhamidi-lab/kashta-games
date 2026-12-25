import type { PlayCount } from "#protocol/owner.ts";
import { counted, TIMES } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { Bars } from "#web/owner/bars.tsx";
import { TopThree } from "#web/owner/top-three.tsx";

import styles from "#web/owner/reviews-panel.module.css";

const NAMED = 3;

const timesText = (count: number) => (count === 0 ? "ما انلعبت" : counted(count, TIMES));

// what: the plays come with the most played first.
export const PlaysPanel = ({ plays }: { plays: PlayCount[] }) => {
  const most = Math.max(1, ...plays.map(({ count }) => count));
  const played = plays.filter(({ count }) => count > 0);
  return (
    <>
      <TopThree
        title="أكثر ٣ فقرات تنلعب"
        empty="ما انلعبت أي فقرة للحين"
        entries={played.slice(0, NAMED).map(({ segment, count }) => ({ segment, value: timesText(count) }))}
      />
      <section className={styles.panel}>
        <h2>كم مرة انلعبت كل فقرة</h2>
        <p className={styles.from}>الجولة كلها تنحسب مرة. واللعب من جوال واحد بدون رابط ما ينحسب</p>
        <Bars
          bars={plays.map(({ segment, count }) => ({
            key: segment,
            label: SEGMENT_NAME[segment],
            share: (count / most) * 100,
            value: timesText(count),
          }))}
        />
      </section>
    </>
  );
};

import type { Overview } from "#protocol/owner.ts";
import { scoreText } from "#web/copy/arabic.ts";
import { dayName } from "#web/copy/day-name.ts";
import { PlaysPanel } from "#web/owner/plays-panel.tsx";
import { LinkStrip } from "#web/ui/link-strip.tsx";

import styles from "#web/owner/stats-panel.module.css";

export const StatsPanel = ({ stats: { online, days, plays } }: { stats: Overview["stats"] }) => {
  const [today] = days;
  const tiles = [
    { label: "في الموقع الحين", value: online },
    { label: "لاعبين اليوم", value: today?.players ?? 0 },
    { label: "ألعاب اليوم", value: today?.games ?? 0 },
    { label: "زوار اليوم", value: today?.visitors ?? 0 },
  ];
  return (
    <section className={styles.stats}>
      <dl className={styles.tiles}>
        {tiles.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{scoreText(value)}</dd>
          </div>
        ))}
      </dl>
      <LinkStrip
        href="/tv"
        icon="tv"
        title="شاشة العرض"
        text="اكتب رمز أي لعبة، وتطلع كبيرة على التلفزيون أو البروجيكتور"
      />
      <PlaysPanel plays={plays} />
      <table className={styles.table}>
        <caption>آخر أسبوعين</caption>
        <thead>
          <tr>
            <th scope="col">اليوم</th>
            <th scope="col">لاعبين</th>
            <th scope="col">ألعاب</th>
            <th scope="col">زوار</th>
          </tr>
        </thead>
        <tbody>
          {days.map(({ day, players, games, visitors }) => (
            <tr key={day}>
              <th scope="row">{dayName(day)}</th>
              <td>{scoreText(players)}</td>
              <td>{scoreText(games)}</td>
              <td>{scoreText(visitors)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

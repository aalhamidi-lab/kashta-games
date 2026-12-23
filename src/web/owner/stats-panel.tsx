import type { Overview } from "#protocol/owner.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";

import styles from "#web/owner/stats-panel.module.css";

const dayName = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
  weekday: "long",
  day: "numeric",
  month: "numeric",
  timeZone: "UTC",
});

export const StatsPanel = ({ stats: { online, days } }: { stats: Overview["stats"] }) => {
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
              <th scope="row">{dayName.format(new Date(day))}</th>
              <td>{arabicNumber(players)}</td>
              <td>{arabicNumber(games)}</td>
              <td>{arabicNumber(visitors)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

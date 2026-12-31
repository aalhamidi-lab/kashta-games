import { useUnveiledPeople } from "#web/stage/party/use-unveiled.ts";
import { ScoreRow } from "#web/stage/results/score-row.tsx";
import { standings } from "#web/stage/results/standings.ts";

import styles from "#web/stage/results/score-label.module.css";

interface ScoreLabelProps {
  title: string;
  subtitle: string;
  gains?: Record<string, number>;
}

// what: the standing, drawn like the label on the back of a pack of salt.
export const ScoreLabel = ({ title, subtitle, gains = {} }: ScoreLabelProps) => {
  const people = useUnveiledPeople();
  return (
    <section className={styles.label}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.sub}>{subtitle}</p>
      <ol>
        {standings(people).map(standing => (
          <ScoreRow key={standing.person.id} standing={standing} gain={gains[standing.person.id] ?? 0} />
        ))}
      </ol>
    </section>
  );
};

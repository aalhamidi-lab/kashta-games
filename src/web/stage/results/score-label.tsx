import { useUnveiledPeople } from "#web/stage/party/use-unveiled.ts";
import { HeldNote } from "#web/stage/results/held-note.tsx";
import { ScoreRow } from "#web/stage/results/score-row.tsx";
import { standings } from "#web/stage/results/standings.ts";
import { useSlide } from "#web/ui/use-slide.ts";

import styles from "#web/stage/results/score-label.module.css";

interface ScoreLabelProps {
  title: string;
  subtitle: string;
  gains?: Record<string, number>;
}

// what: the standing, drawn like the label on the back of a pack of salt.
export const ScoreLabel = ({ title, subtitle, gains = {} }: ScoreLabelProps) => {
  const people = useUnveiledPeople();
  const list = useSlide();
  return (
    <section className={styles.label}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.sub}>{subtitle}</p>
      <ol ref={list}>
        {standings(people).map((standing, turn) => (
          <ScoreRow key={standing.person.id} standing={standing} gain={gains[standing.person.id] ?? 0} turn={turn} />
        ))}
      </ol>
      <HeldNote className={styles.note} />
    </section>
  );
};

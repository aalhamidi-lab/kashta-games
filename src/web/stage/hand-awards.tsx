import { signed } from "#web/stage/awards.ts";
import { hidesFaces } from "#web/stage/plain-faces.ts";
import type { HandAwarding } from "#web/stage/use-hand-awards.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { PersonMark } from "#web/ui/person-mark.tsx";

import styles from "#web/stage/hand-awards.module.css";

interface HandAwardsProps {
  awarding: HandAwarding;
  // what: on the page itself, alone in the card that rises over it, or in the card beside what the host got.
  place?: "page" | "card" | "beside";
}

// why: around one phone the answers are said out loud, so the host gives the points by hand.
export const HandAwards = ({ awarding: { people, title, give, takeBack }, place = "page" }: HandAwardsProps) => {
  const isPlain = hidesFaces(useView().stage);
  const isInCard = place !== "page";
  const tone = isInCard ? "mist" : "salt";
  return (
    <section className={cx(styles.panel, isInCard && styles.inCard, place === "card" && styles.alone)}>
      <h3 className={styles.title}>
        <span>{title ?? "مين جاوب صح؟"}</span> <span className={styles.hint}>اضغط اسمه</span>
      </h3>
      <Button
        size="small"
        tone="plain"
        className={cx(styles.undo, takeBack === null && styles.unused)}
        disabled={takeBack === null}
        onClick={takeBack ?? undefined}
        aria-label="تراجع"
      >
        <Icon name="undo" />
        <span className={styles.undoWord}>تراجع</span>
      </Button>
      <div className={styles.names}>
        {people.map(({ id, name, face, isGiven, points }) => (
          <Button
            key={id}
            size="small"
            tone={isGiven ? "sun" : tone}
            className={cx(isGiven && styles.given)}
            disabled={isGiven}
            onClick={() => give(id)}
          >
            <span className={styles.mark}>
              {isGiven ? (
                <b className={styles.points}>{signed(points)}</b>
              ) : (
                <PersonMark name={name} face={face} isPlain={isPlain} size={32} />
              )}
            </span>
            <span className={styles.name}>{name}</span>
          </Button>
        ))}
      </div>
    </section>
  );
};

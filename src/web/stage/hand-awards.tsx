import { signed } from "#web/stage/awards.ts";
import { hidesFaces } from "#web/stage/plain-faces.ts";
import type { HandAwarding } from "#web/stage/use-hand-awards.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";
import { PersonMark } from "#web/ui/person-mark.tsx";

import styles from "#web/stage/hand-awards.module.css";

const FULL = 10;

interface HandAwardsProps {
  awarding: HandAwarding;
  // what: on the page itself, alone in the card that rises over it, or in the card beside what the host got.
  place?: "page" | "card" | "beside";
}

// why: whoever has no phone answers out loud, so the host gives them the points by hand.
export const HandAwards = ({ awarding: { guests, title, give, takeBack }, place = "page" }: HandAwardsProps) => {
  const { isSolo } = useTable();
  const isPlain = hidesFaces(useView().stage);
  const isInCard = place !== "page";
  const tone = isInCard ? "mist" : "salt";
  return (
    <section className={cx(styles.panel, isInCard && styles.inCard, place === "card" && styles.alone)}>
      <h3 className={styles.title}>
        <span>{title ?? (isSolo ? "مين جاوب صح؟" : "جاوب صح بدون جوال؟")}</span>{" "}
        <span className={styles.hint}>اضغط اسمه</span>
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
        {guests.map(({ id, name, face, isGiven }) => (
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
                <b className={styles.points}>{signed(FULL)}</b>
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

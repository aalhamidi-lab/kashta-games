import type { HuntView, RoundView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { AllHit } from "#web/stage/hunt/all-hit.tsx";
import { huntParts } from "#web/stage/hunt/hunt-parts.tsx";
import { hasFoundAll, readerOf } from "#web/stage/hunt/hunt-view.ts";
import { huntWords } from "#web/stage/hunt/hunt-words.ts";
import { useHits } from "#web/stage/hunt/use-hits.ts";
import { RoundClock } from "#web/stage/round-clock.tsx";
import { nextIn } from "#web/stage/turn/turn-call.ts";
import { VerdictCard } from "#web/stage/verdict-card.tsx";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/hunt/hunt-stage.module.css";
import stage from "#web/stage/stage.module.css";

interface HuntStageProps {
  round: RoundView;
  ask: HuntView;
}

export const HuntStage = ({ round, ask }: HuntStageProps) => {
  const view = useView();
  const { people, me } = view;
  const { hit, outcomeOf } = useHits(ask);
  const reader = readerOf(ask, view);
  const onHit = ask.canPlay && !ask.isClosing ? hit : undefined;
  const { goal, field, end } = huntParts(ask, reader, { outcomeOf, onHit });
  return (
    <section className={cx(stage.round, styles.sideways, ask.kind === "whack" && styles.beside)}>
      <div className={styles.head}>
        {goal}
        <RoundClock round={round} />
      </div>
      {ask.isRevealed && end}
      {!ask.isRevealed && (hasFoundAll(ask) ? <AllHit ask={ask} /> : field)}
      {ask.isRevealed && (
        <VerdictCard
          words={huntWords(ask, { people, me: reader, next: nextIn(round) })}
          points={pointsOf(ask, ask.player ?? me)}
        />
      )}
    </section>
  );
};

import type { BalloonsView, RoundView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { AllPopped } from "#web/stage/balloons/all-popped.tsx";
import { isPassedAround } from "#web/stage/balloons/one-phone.ts";
import { RightWords } from "#web/stage/balloons/right-words.tsx";
import { SkyTopic } from "#web/stage/balloons/sky-topic.tsx";
import { skyWords } from "#web/stage/balloons/sky-words.ts";
import { Sky } from "#web/stage/balloons/sky.tsx";
import { usePops } from "#web/stage/balloons/use-pops.ts";
import { RoundClock } from "#web/stage/round-clock.tsx";
import { VerdictCard } from "#web/stage/verdict-card.tsx";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/balloons/balloons-stage.module.css";
import stage from "#web/stage/stage.module.css";

interface BalloonsStageProps {
  round: RoundView;
  ask: BalloonsView;
}

const hasAll = ({ mine, rightCount }: BalloonsView) => mine.filter(({ isRight }) => isRight).length === rightCount;

export const BalloonsStage = ({ round, ask }: BalloonsStageProps) => {
  const view = useView();
  const { people, me } = view;
  const { pop, outcomeOf } = usePops(ask);
  // why: a phone that goes around speaks to everyone, so it calls each player by name.
  const reader = ask.player !== null && isPassedAround(view) ? null : me;
  const words = ask.isRevealed ? skyWords(ask, { people, me: reader, next: round.queue[0] }) : null;
  return (
    <section className={cx(stage.round, styles.sideways)}>
      <div className={styles.head}>
        <SkyTopic ask={ask} />
        <RoundClock round={round} />
      </div>
      {words !== null && <RightWords ask={ask} />}
      {words === null && hasAll(ask) && <AllPopped ask={ask} />}
      {words === null && !hasAll(ask) && (
        <Sky ask={ask} outcomeOf={outcomeOf} onPop={ask.canPop && !ask.isClosing ? pop : undefined} />
      )}
      {words !== null && <VerdictCard words={words} points={pointsOf(ask, ask.player ?? me)} />}
    </section>
  );
};

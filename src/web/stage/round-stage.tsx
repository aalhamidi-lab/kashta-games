import type { RoundView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { AskEnd } from "#web/stage/ask-end.tsx";
import { BalloonsStage } from "#web/stage/balloons/balloons-stage.tsx";
import { ChoiceStage } from "#web/stage/choice/choice-stage.tsx";
import { Countdown } from "#web/stage/countdown.tsx";
import { LineStage } from "#web/stage/line/line-stage.tsx";
import { RoundClock } from "#web/stage/round-clock.tsx";
import type { AnswerView } from "#web/stage/verdict-words.ts";
import { WordStage } from "#web/stage/word/word-stage.tsx";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/stage.module.css";

const stageFor = (ask: AnswerView, segment: RoundView["segment"]) => {
  switch (ask.kind) {
    case "choice":
      return <ChoiceStage key={ask.id} ask={ask} segment={segment} />;
    case "word":
      return <WordStage key={ask.id} ask={ask} />;
    case "line":
      return <LineStage key={ask.id} ask={ask} />;
  }
};

export const RoundStage = ({ round }: { round: RoundView }) => {
  const { ask, segment, no, total } = round;
  const { isHost } = useView();
  const isOpen = useHasPassed(ask.opensAt);
  if (!isOpen) return <Countdown round={round} />;
  if (ask.kind === "balloons") return <BalloonsStage key={ask.id} round={round} ask={ask} />;

  return (
    <section className={cx(styles.round, isHost && styles.hosted)}>
      <header className={styles.head}>
        <Art name={`segment-${segment}`} className={styles.art} />
        <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
        <span className={styles.count}>{`${arabicNumber(no)} من ${arabicNumber(total)}`}</span>
      </header>
      <RoundClock round={round} />
      {stageFor(ask, segment)}
      <AskEnd ask={ask} segment={segment} />
    </section>
  );
};

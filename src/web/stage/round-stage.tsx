import type { RoundView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { AskEnd } from "#web/stage/ask-end.tsx";
import { BESIDE } from "#web/stage/beside.ts";
import { ChoiceStage } from "#web/stage/choice/choice-stage.tsx";
import { ClueStage } from "#web/stage/clue/clue-stage.tsx";
import { Countdown } from "#web/stage/countdown.tsx";
import { DishStage } from "#web/stage/dish/dish-stage.tsx";
import { GlobeStage } from "#web/stage/globe/globe-stage.tsx";
import { HuntStage } from "#web/stage/hunt/hunt-stage.tsx";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { LandStage } from "#web/stage/land/land-stage.tsx";
import { LineStage } from "#web/stage/line/line-stage.tsx";
import { MatesStage } from "#web/stage/mates/mates-stage.tsx";
import { RecallStage } from "#web/stage/recall/recall-stage.tsx";
import { RoundClock } from "#web/stage/round-clock.tsx";
import { SameStage } from "#web/stage/same/same-stage.tsx";
import { SearchStage } from "#web/stage/search/search-stage.tsx";
import { startOf } from "#web/stage/start-of.ts";
import { SureStage } from "#web/stage/sure/sure-stage.tsx";
import { callFor, MY_TURN } from "#web/stage/turn/turn-call.ts";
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
      return <ChoiceStage key={ask.id} ask={ask} isVerse={segment === "verse"} />;
    case "sure":
      return <SureStage key={ask.id} ask={ask} />;
    case "mates":
      return <MatesStage key={ask.id} ask={ask} />;
    case "word":
      return <WordStage key={ask.id} ask={ask} />;
    case "dish":
      return <DishStage key={ask.id} ask={ask} />;
    case "line":
      return <LineStage key={ask.id} ask={ask} />;
    case "land":
      return <LandStage key={ask.id} ask={ask} />;
    case "clue":
      return <ClueStage key={ask.id} ask={ask} />;
    case "recall":
      return <RecallStage key={ask.id} ask={ask} />;
    case "search":
      return <SearchStage key={ask.id} ask={ask} />;
    case "globe":
      return <GlobeStage key={ask.id} ask={ask} />;
  }
};

export const RoundStage = ({ round }: { round: RoundView }) => {
  const { ask, segment, no, total } = round;
  const view = useView();
  const isOpen = useHasPassed(startOf(ask));
  if (!isOpen) return <Countdown round={round} />;
  if (isHuntView(ask)) return <HuntStage key={ask.id} round={round} ask={ask} />;

  if (ask.kind === "same") return <SameStage key={ask.id} round={round} ask={ask} />;

  const call = callFor(ask, view);
  return (
    <section className={cx(styles.round, view.isHost && styles.hosted, BESIDE.has(ask.kind) && styles.beside)}>
      <header className={styles.head}>
        <Art name={`segment-${segment}`} className={styles.art} />
        <h1 className={cx(styles.name, call?.title === MY_TURN && styles.mine)}>
          {call === null ? SEGMENT_NAME[segment] : call.title}
        </h1>
        <span className={styles.count}>{`${arabicNumber(no)} من ${arabicNumber(total)}`}</span>
      </header>
      <RoundClock round={round} />
      {stageFor(ask, segment)}
      <AskEnd round={round} ask={ask} />
    </section>
  );
};

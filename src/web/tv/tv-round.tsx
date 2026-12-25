import type { RoundView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { ClueStage } from "#web/stage/clue/clue-stage.tsx";
import { Countdown } from "#web/stage/countdown.tsx";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { LandStage } from "#web/stage/land/land-stage.tsx";
import { MazeStage } from "#web/stage/maze/maze-stage.tsx";
import { RecallStage } from "#web/stage/recall/recall-stage.tsx";
import { RoundClock } from "#web/stage/round-clock.tsx";
import { startOf } from "#web/stage/start-of.ts";
import type { WrittenView } from "#web/stage/verdict-words.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvAnswers } from "#web/tv/tv-answers.tsx";
import { TvChoice } from "#web/tv/tv-choice.tsx";
import { TvDish } from "#web/tv/tv-dish.tsx";
import { TvGlobe } from "#web/tv/tv-globe.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvHunt } from "#web/tv/tv-hunt.tsx";
import { TvLine } from "#web/tv/tv-line.tsx";
import { TvMates } from "#web/tv/tv-mates.tsx";
import { TvSame } from "#web/tv/tv-same.tsx";
import { TvSure } from "#web/tv/tv-sure.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";
import { TvWord } from "#web/tv/tv-word.tsx";

const askFor = (ask: WrittenView, segment: RoundView["segment"]) => {
  switch (ask.kind) {
    case "choice":
      return <TvChoice ask={ask} isVerse={segment === "verse"} />;
    case "word":
      return <TvWord ask={ask} />;
    case "line":
      return <TvLine ask={ask} />;
    // why: a screen has no seat, so these draw what a phone draws to somebody who only watches.
    case "land":
      return <LandStage ask={ask} />;
    case "clue":
      return <ClueStage ask={ask} />;
    case "recall":
      return <RecallStage ask={ask} />;
    case "maze":
      return <MazeStage ask={ask} />;
  }
};

export const TvRound = ({ round }: { round: RoundView }) => {
  const { ask, segment, no, total } = round;
  const isOpen = useHasPassed(startOf(ask));
  if (!isOpen) {
    return (
      <Fit key={`before ${ask.id}`}>
        <Countdown round={round} />
      </Fit>
    );
  }

  const note = `${arabicNumber(no)} من ${arabicNumber(total)}`;
  const clock = <RoundClock round={round} />;
  if (isHuntView(ask)) return <TvHunt key={ask.id} ask={ask} note={note} clock={clock} />;
  if (ask.kind === "same") return <TvSame key={ask.id} round={round} ask={ask} note={note} clock={clock} />;
  if (ask.kind === "dish") return <TvDish key={ask.id} ask={ask} note={note} clock={clock} />;
  if (ask.kind === "mates") return <TvMates key={ask.id} ask={ask} note={note} clock={clock} />;
  if (ask.kind === "globe") return <TvGlobe key={ask.id} round={round} ask={ask} note={note} clock={clock} />;
  if (ask.kind === "sure") return <TvSure key={ask.id} round={round} ask={ask} note={note} clock={clock} />;

  return (
    <>
      <TvHead segment={segment} note={note} clock={clock} />
      <Fit key={ask.id}>{askFor(ask, segment)}</Fit>
      {ask.isRevealed ? (
        <TvVerdict key={ask.id} ask={ask} segment={segment} />
      ) : (
        <TvAnswers ask={ask} isRace={segment === "fast"} />
      )}
    </>
  );
};

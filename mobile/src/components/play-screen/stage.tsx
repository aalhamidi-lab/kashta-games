import { useValue } from "@legendapp/state/react";

import { FastStage } from "@/components/play-screen/fast-stage";
import { IdleStage } from "@/components/play-screen/idle-stage";
import { PuzzleStage } from "@/components/play-screen/puzzle-stage";
import { QuizStage } from "@/components/play-screen/quiz-stage";
import { TalkStage } from "@/components/play-screen/talk-stage";
import { Card } from "@/components/ui/card";
import { useRoom } from "@/hooks/use-room";
import { isPuzzleKind, isQuizKind, isTalkDeck, type Segment } from "@/modules/game";

const stageFor = (segment: Segment) => {
  if (isTalkDeck(segment)) return <TalkStage deck={segment} />;
  if (isQuizKind(segment)) return <QuizStage kind={segment} />;
  if (isPuzzleKind(segment)) return <PuzzleStage kind={segment} />;
  return segment === "fast" ? <FastStage /> : <IdleStage />;
};

export function Stage() {
  const { state$ } = useRoom();
  const segment = useValue(state$.game.mode);

  return <Card>{stageFor(segment)}</Card>;
}

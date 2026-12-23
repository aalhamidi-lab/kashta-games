import { useValue } from "@legendapp/state/react";

import { QuizQuestion } from "@/components/play-screen/quiz-question";
import { RoundCurtain } from "@/components/play-screen/round-curtain";
import { useRoom } from "@/hooks/use-room";
import { quizOnStage, type QuizKind } from "@/modules/game";

interface Props {
  kind: QuizKind;
}

export function QuizStage({ kind }: Props) {
  const { state$ } = useRoom();
  const round = useValue(() => quizOnStage(state$.game.get()));

  if (!round?.q) return <RoundCurtain segment={kind} isOver={round?.active === false} />;
  return <QuizQuestion key={round.q.qid} round={round} q={round.q} />;
}

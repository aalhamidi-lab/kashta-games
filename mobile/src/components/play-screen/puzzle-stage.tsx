import { useValue } from "@legendapp/state/react";

import { GetReady } from "@/components/play-screen/get-ready";
import { LinePuzzleBoard } from "@/components/play-screen/line-puzzle-board";
import { NextUp } from "@/components/play-screen/next-up";
import { RoundCurtain } from "@/components/play-screen/round-curtain";
import { StageHeader } from "@/components/play-screen/stage-header";
import { WordPuzzleBoard } from "@/components/play-screen/word-puzzle-board";
import { useRoom } from "@/hooks/use-room";
import { puzzleOnStage, type PuzzleKind } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";
import { SEGMENT_NAME } from "@/utils/segment-copy";

interface Props {
  kind: PuzzleKind;
}

export function PuzzleStage({ kind }: Props) {
  const { state$ } = useRoom();
  const round = useValue(() => puzzleOnStage(state$.game.get()));
  const go = round?.q?.go ?? 0;
  const isHidden = useValue(() => state$.now.get() < go);
  const noun = kind === "word" ? "كلمة" : "بيت";

  if (!round?.q) return <RoundCurtain segment={kind} isOver={round?.active === false} />;

  const { q } = round;
  const board = q.kind === "word" ? <WordPuzzleBoard key={q.rid} q={q} /> : <LinePuzzleBoard key={q.rid} q={q} />;
  return (
    <>
      <StageHeader
        label={SEGMENT_NAME[kind]}
        progress={`${noun} ${arabicNumber(round.n)} من ${arabicNumber(round.total)}`}
      />
      {isHidden ? <GetReady go={go} /> : board}
      {q.done ? <NextUp isOver={!round.active} /> : null}
    </>
  );
}

import { useValue } from "@legendapp/state/react";

import { FastQuestion } from "@/components/play-screen/fast-question";
import { GetReady } from "@/components/play-screen/get-ready";
import { RoundCurtain } from "@/components/play-screen/round-curtain";
import { StageHeader } from "@/components/play-screen/stage-header";
import { useRoom } from "@/hooks/use-room";
import { fastOnStage } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";
import { SEGMENT_NAME } from "@/utils/segment-copy";

export function FastStage() {
  const { state$ } = useRoom();
  const round = useValue(() => fastOnStage(state$.game.get()));
  const go = round?.q?.go ?? 0;
  const isHidden = useValue(() => state$.now.get() < go);

  if (!round?.q) return <RoundCurtain segment="fast" isOver={round?.active === false} />;
  return (
    <>
      <StageHeader
        label={SEGMENT_NAME.fast}
        progress={`سؤال ${arabicNumber(round.n)} من ${arabicNumber(round.total)}`}
      />
      {isHidden ? <GetReady go={go} /> : <FastQuestion key={round.q.rid} isLast={!round.active} q={round.q} />}
    </>
  );
}

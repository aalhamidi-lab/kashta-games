import { Lobby } from "#web/room/lobby.tsx";
import { SegmentIntro } from "#web/room/segment-intro.tsx";
import { ClosingStage } from "#web/stage/closing/closing-stage.tsx";
import { RoundResults } from "#web/stage/results/round-results.tsx";
import { RoundStage } from "#web/stage/round-stage.tsx";
import { TalkStage } from "#web/stage/talk/talk-stage.tsx";
import { useView } from "#web/table/use-table.ts";

export const StageSwitch = () => {
  const { stage, segment } = useView();
  if (stage === null) return segment === "idle" ? <Lobby /> : <SegmentIntro key={segment} segment={segment} />;
  if (stage.kind === "turn") return <TalkStage key={stage.id} turn={stage} />;
  if (stage.kind === "closing") return <ClosingStage key={stage.id} closing={stage} />;
  return stage.isOver ? <RoundResults key={stage.id} round={stage} /> : <RoundStage key={stage.id} round={stage} />;
};

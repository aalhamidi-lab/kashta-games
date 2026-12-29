import { Lobby } from "#web/room/lobby.tsx";
import { SegmentIntro } from "#web/room/segment-intro.tsx";
import { ClosingStage } from "#web/stage/closing/closing-stage.tsx";
import { BluffStage } from "#web/stage/party/bluff-stage.tsx";
import { BombStage } from "#web/stage/party/bomb-stage.tsx";
import { OutsiderStage } from "#web/stage/party/outsider-stage.tsx";
import { TabooStage } from "#web/stage/party/taboo-stage.tsx";
import { RoundResults } from "#web/stage/results/round-results.tsx";
import { RoundStage } from "#web/stage/round-stage.tsx";
import { TalkStage } from "#web/stage/talk/talk-stage.tsx";
import { useView } from "#web/table/use-table.ts";

export const StageSwitch = () => {
  const { stage, segment } = useView();
  if (stage === null) return segment === "idle" ? <Lobby /> : <SegmentIntro key={segment} segment={segment} />;
  if (stage.kind === "turn") return <TalkStage key={stage.id} turn={stage} />;
  if (stage.kind === "closing") return <ClosingStage key={stage.id} closing={stage} />;
  if (stage.kind === "outsider") return <OutsiderStage key={stage.id} game={stage} />;
  if (stage.kind === "taboo") return <TabooStage key={stage.id} taboo={stage} />;
  if (stage.kind === "bomb") return <BombStage key={stage.id} bomb={stage} />;
  if (stage.kind === "bluff") return <BluffStage key={stage.id} bluff={stage} />;
  return stage.isOver ? <RoundResults key={stage.id} round={stage} /> : <RoundStage key={stage.id} round={stage} />;
};

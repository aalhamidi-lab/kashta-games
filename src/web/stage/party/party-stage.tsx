import { DialStage } from "#web/stage/dial/dial-stage.tsx";
import { BluffStage } from "#web/stage/party/bluff-stage.tsx";
import { BombStage } from "#web/stage/party/bomb-stage.tsx";
import { FunnyStage } from "#web/stage/party/funny-stage.tsx";
import { OutsiderStage } from "#web/stage/party/outsider-stage.tsx";
import { TabooStage } from "#web/stage/party/taboo-stage.tsx";
import { TaleStage } from "#web/stage/party/tale-stage.tsx";
import { SketchStage } from "#web/stage/sketch/sketch-stage.tsx";
import type { PartyView } from "#web/table/party-view.ts";

export const PartyStage = ({ stage }: { stage: PartyView }) => {
  switch (stage.kind) {
    case "outsider":
      return <OutsiderStage game={stage} />;
    case "taboo":
      return <TabooStage taboo={stage} />;
    case "bomb":
      return <BombStage bomb={stage} />;
    case "bluff":
      return <BluffStage bluff={stage} />;
    case "funny":
      return <FunnyStage funny={stage} />;
    case "tale":
      return <TaleStage tale={stage} />;
    case "sketch":
      return <SketchStage sketch={stage} />;
    case "dial":
      return <DialStage dial={stage} />;
  }
};

import { useState } from "react";

import type { Segment, StageView } from "#game/index.ts";
import { useLeave } from "#web/host/use-leave.ts";
import { hasEnded } from "#web/table/has-ended.ts";
import { isPartyView } from "#web/table/party-view.ts";
import { useAct, useView } from "#web/table/use-table.ts";

export const isBusy = (stage: StageView | null) => {
  if (isPartyView(stage)) return !hasEnded(stage);
  if (stage?.kind === "round") return !stage.isOver;
  return stage?.kind === "turn" && (stage.phase === "talking" || stage.phase === "rating");
};

export const useChooseSegment = (onDone: () => void) => {
  const { segment: current, stage, removed } = useView();
  const act = useAct();
  const [asking, setAsking] = useState<Segment | null>(null);

  const { leaving, leave, isCut, stay } = useLeave();

  const go = (segment: Segment) => {
    void act({ type: "segment", segment });
    onDone();
  };
  const choose = (segment: Segment) => {
    if (isCut({ type: "segment", segment })) leave({ type: "segment", segment });
    else if (isBusy(stage)) setAsking(segment);
    else go(segment);
  };
  const confirm = () => {
    if (asking !== null) go(asking);
  };
  return { current, removed, asking, leaving, stay, choose, confirm, cancel: () => setAsking(null) };
};

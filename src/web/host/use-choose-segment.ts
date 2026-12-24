import { useState } from "react";

import type { Segment, StageView } from "#game/index.ts";
import { useAct, useView } from "#web/table/use-table.ts";

const isBusy = (stage: StageView | null) => {
  if (stage === null) return false;
  return stage.kind === "round" ? !stage.isOver : stage.phase === "talking" || stage.phase === "rating";
};

export const useChooseSegment = (onDone: () => void) => {
  const { segment: current, stage, removed } = useView();
  const act = useAct();
  const [asking, setAsking] = useState<Segment | null>(null);

  const go = (segment: Segment) => {
    void act({ type: "segment", segment });
    onDone();
  };
  const choose = (segment: Segment) => {
    if (isBusy(stage)) setAsking(segment);
    else go(segment);
  };
  const confirm = () => {
    if (asking !== null) go(asking);
  };
  return { current, removed, asking, choose, confirm, cancel: () => setAsking(null) };
};

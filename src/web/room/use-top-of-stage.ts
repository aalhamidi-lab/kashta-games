import { useLayoutEffect, useRef } from "react";

import type { StageView } from "#game/index.ts";
import { isPartyView, partOfParty } from "#web/table/party-view.ts";
import { useView } from "#web/table/use-table.ts";

const partOf = (stage: StageView) => {
  if (stage.kind === "closing") return stage.id;
  if (stage.kind === "titles") return `${stage.id} ${stage.isOut}`;
  if (stage.kind === "round") return stage.isOver ? stage.id : stage.ask.id;
  if (isPartyView(stage)) return partOfParty(stage);
  // why: the topic stays as it is when the talk starts, and whoever scrolled down to it stays with it.
  const isTalk = stage.phase === "ready" || stage.phase === "talking";
  return `${stage.id} ${isTalk ? "talk" : stage.phase}`;
};

// why: a page that was scrolled down for one thing would show the next from its middle, with the start out of sight.
export const useTopOfStage = (isJoining: boolean) => {
  const { segment, stage } = useView();
  const playing = stage === null ? segment : partOf(stage);
  const part = isJoining ? "join" : playing;
  const shown = useRef(part);
  useLayoutEffect(() => {
    if (shown.current === part) return;
    shown.current = part;
    window.scrollTo(0, 0);
  }, [part]);
};

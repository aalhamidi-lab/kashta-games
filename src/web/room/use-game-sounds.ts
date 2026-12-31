import { useEffect, useRef } from "react";

import type { StageView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useCueAt } from "#web/sound/use-cue-at.ts";
import { hidesFaces } from "#web/stage/plain-faces.ts";
import { isPartyView, partOfParty } from "#web/table/party-view.ts";
import { useSecondsLeft } from "#web/table/use-clock.ts";
import { useView } from "#web/table/use-table.ts";

const LAST_SECONDS = 5;
const BEAT_MS = 600;

interface Moments {
  id: string;
  opensAt: number | null;
  endsAt: number | null;
}

const NOTHING: Moments = { id: "", opensAt: null, endsAt: null };

const momentsOf = (stage: StageView | null): Moments => {
  if (stage?.kind === "turn") return { id: `${stage.id}${stage.phase}`, opensAt: null, endsAt: stage.endsAt };
  // why: nobody knows when the bomb goes off, so it has a fuse in the place of a clock.
  if (stage?.kind === "bomb") return NOTHING;
  if (isPartyView(stage)) return { id: partOfParty(stage), opensAt: null, endsAt: stage.endsAt };
  if (stage?.kind !== "round" || stage.isOver || stage.ask.isRevealed || stage.ask.isClosing) return NOTHING;
  const { ask } = stage;
  if (ask.kind === "sure" && ask.step === "choosing") {
    return { id: ask.id, opensAt: ask.choosesAt, endsAt: ask.opensAt };
  }
  return { id: ask.id, opensAt: ask.opensAt, endsAt: ask.endsAt };
};

// why: a heart that races has no place beside a verse or a prophet, where the plain clock stays.
const isCalm = (stage: StageView | null) =>
  hidesFaces(stage) || (stage?.kind === "round" && (stage.segment === "verse" || stage.segment === "prophet"));

const isTalking = (stage: StageView | null) =>
  (stage?.kind === "turn" && stage.phase === "talking") ||
  (stage?.kind === "taboo" && stage.step === "talking") ||
  (stage?.kind === "tale" && stage.step === "telling");

// what: the sounds everyone hears together: the count in, the start, the last seconds and the end of a talk.
export const useGameSounds = () => {
  const { stage } = useView();
  const { id, opensAt, endsAt } = momentsOf(stage);
  const untilOpen = useSecondsLeft(opensAt);
  const untilEnd = useSecondsLeft(endsAt);
  const isTicking = untilOpen > 0 || (untilEnd > 0 && untilEnd <= LAST_SECONDS);
  const chosen = stage?.kind === "round" && stage.ask.kind === "sure" && stage.ask.step === "chosen" ? id : null;
  // why: both clocks run at once, and each ticks a little apart from the other.
  const tick = isTicking ? `${id} ${untilOpen > 0 ? untilOpen : -untilEnd}` : null;
  const beat = untilOpen > 0 || isCalm(stage) ? "clock" : "heart";
  const tickedAt = useRef(0);
  useCueAt(opensAt, "go");
  useCueAt(isTalking(stage) ? endsAt : null, "whistle");
  useEffect(() => {
    if (chosen !== null) playCue("shaker");
  }, [chosen]);
  useEffect(() => {
    // why: a count that starts between two seconds shows its next number at once, and that is still one beat.
    if (tick === null || performance.now() - tickedAt.current < BEAT_MS) return;
    tickedAt.current = performance.now();
    playCue(beat);
  }, [tick, beat]);
};

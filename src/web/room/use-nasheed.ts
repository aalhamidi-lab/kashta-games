import { useEffect, useState, useSyncExternalStore } from "react";

import { nasheedPlan } from "#web/room/nasheed-plan.ts";
import { isTouched, muted } from "#web/sound/cues.ts";
import { playNasheed } from "#web/sound/nasheed.ts";
import { useTableState, useView } from "#web/table/use-table.ts";

const TAKE_OVER_MS = 4000;

const onVisibility = (listener: () => void) => {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
};

const isInSight = () => document.visibilityState === "visible";

// what: says yes once it has been so for a while, and no at once. Whatever was so from the start needs no while.
const useStays = (isSo: boolean, wait: number) => {
  const [isSure, setIsSure] = useState(isSo);
  useEffect(() => {
    const timer = window.setTimeout(setIsSure, isSo ? wait : 0, isSo);
    return () => window.clearTimeout(timer);
  }, [isSo, wait]);
  return isSo && isSure;
};

// what: the owner's nasheed around the segments, out of the one phone or screen that plays it for the room.
export const useNasheed = (isInGame: boolean) => {
  const { isSpeaker, link } = useTableState();
  const view = useView();
  const plan = isInGame ? nasheedPlan(view) : null;
  const isLow = plan?.isLow ?? false;
  // why: the one before may only be reloading its page, and one without a line does not hear that another plays by now.
  const isChosen = useStays(isSpeaker && link === "live", TAKE_OVER_MS);
  const isTime = useStays(plan !== null, plan?.wait ?? 0);
  const isMuted = useSyncExternalStore(muted.subscribe, muted.get);
  const hasSound = useSyncExternalStore(isTouched.subscribe, isTouched.get);
  const isSeen = useSyncExternalStore(onVisibility, isInSight);
  const isPlaying = isChosen && isTime && view.settings.hasNasheed && hasSound && !isMuted && isSeen;
  useEffect(() => (isPlaying ? playNasheed(isLow) : undefined), [isPlaying, isLow]);
};

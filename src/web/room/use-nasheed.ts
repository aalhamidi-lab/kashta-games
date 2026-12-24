import { useEffect, useState, useSyncExternalStore } from "react";

import { isTouched, muted } from "#web/sound/cues.ts";
import { playNasheed } from "#web/sound/nasheed.ts";
import { useTableState, useView } from "#web/table/use-table.ts";

const TAKE_OVER_MS = 4000;

const onVisibility = (listener: () => void) => {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
};

const isInSight = () => document.visibilityState === "visible";

// why: the one before may only be reloading its page, and one without a line does not hear that another plays by now.
const useIsSpeaker = () => {
  const { isSpeaker, link } = useTableState();
  const isChosen = isSpeaker && link === "live";
  const [isSure, setIsSure] = useState(isChosen);
  useEffect(() => {
    const timer = window.setTimeout(setIsSure, isChosen ? TAKE_OVER_MS : 0, isChosen);
    return () => window.clearTimeout(timer);
  }, [isChosen]);
  return isChosen && isSure;
};

// what: the owner's nasheed behind the start and the break, out of the one phone or screen that plays it for the room.
export const useNasheed = () => {
  const isSpeaker = useIsSpeaker();
  const { settings } = useView();
  const isMuted = useSyncExternalStore(muted.subscribe, muted.get);
  const hasSound = useSyncExternalStore(isTouched.subscribe, isTouched.get);
  const isSeen = useSyncExternalStore(onVisibility, isInSight);
  const isPlaying = isSpeaker && settings.hasNasheed && hasSound && !isMuted && isSeen;
  useEffect(() => (isPlaying ? playNasheed() : undefined), [isPlaying]);
};

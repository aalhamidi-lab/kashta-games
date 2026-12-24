import { useEffect, useSyncExternalStore } from "react";

import { isTouched, muted } from "#web/sound/cues.ts";
import { playNasheed } from "#web/sound/nasheed.ts";
import { useTableState, useView } from "#web/table/use-table.ts";

const onVisibility = (listener: () => void) => {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
};

const isInSight = () => document.visibilityState === "visible";

// what: the owner's nasheed behind the start and the break, out of the one phone or screen that plays it for the room.
export const useNasheed = () => {
  const { isSpeaker } = useTableState();
  const { settings } = useView();
  const isMuted = useSyncExternalStore(muted.subscribe, muted.get);
  const hasSound = useSyncExternalStore(isTouched.subscribe, isTouched.get);
  const isSeen = useSyncExternalStore(onVisibility, isInSight);
  const isPlaying = isSpeaker && settings.hasNasheed && hasSound && !isMuted && isSeen;
  useEffect(() => (isPlaying ? playNasheed() : undefined), [isPlaying]);
};

import { useEffect } from "react";

// why: a phone that dims in the middle of a talk or a question drops out of the game.
export const useWakeLock = () => {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return undefined;
    const held: { lock: WakeLockSentinel | null; isOver: boolean } = { lock: null, isOver: false };
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      const lock = await navigator.wakeLock.request("screen").catch(() => null);
      if (held.isOver) void lock?.release();
      else held.lock = lock;
    };
    void hold();
    const onVisibility = () => void hold();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      held.isOver = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void held.lock?.release();
    };
  }, []);
};

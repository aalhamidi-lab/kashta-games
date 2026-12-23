import { useValue } from "@legendapp/state/react";

import { useRoom } from "@/hooks/use-room";

export const useSecondsLeft = (until: number) => {
  const { state$ } = useRoom();
  return useValue(() => Math.max(0, Math.ceil((until - state$.now.get()) / 1000)));
};

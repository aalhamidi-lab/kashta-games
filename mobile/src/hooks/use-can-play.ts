import { useValue } from "@legendapp/state/react";

import { useRoom } from "@/hooks/use-room";

export const useCanPlay = (end: number) => {
  const { state$ } = useRoom();
  return useValue(() => state$.me.get() !== null && state$.now.get() < end);
};

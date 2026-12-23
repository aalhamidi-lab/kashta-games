import { useObserveEffect } from "@legendapp/state/react";

import { useRoom } from "@/hooks/use-room";
import { playChime } from "@/lib/chime";
import { settledSubjectOf } from "@/modules/game";

export const useChime = () => {
  const { state$ } = useRoom();

  useObserveEffect(
    () => settledSubjectOf(state$.game.get()),
    ({ value, previous }) => {
      if (previous !== undefined && value) playChime();
    }
  );
};

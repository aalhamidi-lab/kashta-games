import { useValue } from "@legendapp/state/react";

import { Outcome } from "@/components/play-screen/outcome";
import { useRoom } from "@/hooks/use-room";
import { leaderOf } from "@/modules/game";
import { arabicNumber } from "@/utils/arabic-number";

export function Leader() {
  const { state$ } = useRoom();
  const leader = useValue(() => {
    const top = leaderOf(state$.game.get());
    return top && `المتصدر: ${top.name} (${arabicNumber(top.points)})`;
  });

  return leader === null ? null : <Outcome>{leader}</Outcome>;
}

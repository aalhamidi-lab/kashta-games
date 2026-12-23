import { useValue } from "@legendapp/state/react";

import { GuideNote } from "@/components/ui/guide-note";
import { useRoom } from "@/hooks/use-room";
import { PLAYER_GUIDE } from "@/utils/segment-copy";

export function PlayerGuide() {
  const { state$ } = useRoom();
  const segment = useValue(state$.game.mode);

  return <GuideNote title="طريقة اللعب">{PLAYER_GUIDE[segment]}</GuideNote>;
}

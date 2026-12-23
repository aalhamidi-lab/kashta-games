import { useValue } from "@legendapp/state/react";

import { Outcome } from "@/components/play-screen/outcome";
import { useRoom } from "@/hooks/use-room";
import { arabicNumber } from "@/utils/arabic-number";

interface Props {
  subject: string;
  signal: "answered" | "tried" | "rated";
  verb: string;
  closesAt?: number;
}

export function PlayersDone({ subject, signal, verb, closesAt }: Props) {
  const { isSolo, state$ } = useRoom();
  const players = useValue(state$.game.devs);
  const done = useValue(() => {
    const signals = state$.signals.get();
    return signals.subject === subject ? signals[signal] : 0;
  });
  const goal = closesAt === undefined ? ` من ${arabicNumber(players)}` : `، ويتقفل عند ${arabicNumber(closesAt)}`;

  return isSolo ? null : <Outcome.Next>{`${verb} ${arabicNumber(done)}${goal}`}</Outcome.Next>;
}

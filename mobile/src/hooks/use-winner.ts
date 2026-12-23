import { useValue } from "@legendapp/state/react";

import { useRoom } from "@/hooks/use-room";

interface Contest {
  rid: string;
  done: boolean;
  winner: string | null;
}

export const useWinner = ({ rid, done, winner }: Contest) => {
  const { state$ } = useRoom();
  return useValue(() => {
    if (done) return winner;
    const signals = state$.signals.get();
    return signals.subject === rid ? (signals.winner?.name ?? null) : null;
  });
};

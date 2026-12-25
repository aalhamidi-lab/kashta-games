import type { ReactNode } from "react";

import type { WhackView } from "#game/index.ts";
import { useWanted } from "#web/stage/whack/use-wanted.ts";
import { nameOf } from "#web/stage/whack/wanted-words.ts";
import { TvHead } from "#web/tv/tv-head.tsx";

interface TvWantedProps {
  ask: WhackView;
  note: string;
  clock: ReactNode;
}

// what: the top of the screen with whom to hit now. Once the board is over there is nobody left to hit.
export const TvWanted = ({ ask, note, clock }: TvWantedProps) => {
  const { head } = useWanted(ask);
  return ask.isRevealed ? (
    <TvHead segment="whack" note={note} clock={clock} />
  ) : (
    <TvHead segment="whack" title={`اجلد: ${nameOf(head)}`} face={head.face} note={note} clock={clock} />
  );
};

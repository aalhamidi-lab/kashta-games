import { useState } from "react";

import type { OutsiderView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useLean } from "#web/stage/party/use-lean.ts";
import { playedHere } from "#web/stage/party/use-secret.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useAct } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

// what: who votes on this phone next, and whether it still has to reach their hand.
export const useVote = (game: OutsiderView) => {
  const act = useAct();
  const lean = useLean(game.id);
  const pressOnce = useSinglePress();
  const isOnePhone = useIsOnePhone();
  const [ready, setReady] = useState<string | null>(null);
  const voter = playedHere(game).find(person => !game.voted.includes(person)) ?? null;
  const isPassedOn = isOnePhone || voter !== game.mine?.person;

  const vote = (suspect: string) =>
    pressOnce(() => {
      if (voter === null) return;
      playCue("tap");
      void act({ type: "vote", game: game.id, person: voter, suspect });
    });
  return {
    voter,
    isCovered: isPassedOn && ready !== voter,
    uncover: () => pressOnce(() => setReady(voter)),
    vote,
    lean: (suspect: string) => voter !== null && lean(voter, suspect),
  };
};

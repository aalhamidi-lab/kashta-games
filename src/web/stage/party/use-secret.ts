import { useState } from "react";

import type { OutsiderView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useAct } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

// what: the people this phone plays for: first its own person, and then those without a phone.
export const playedHere = ({ mine, guests }: OutsiderView) => [...(mine === null ? [] : [mine.person]), ...guests];

// what: whose card this phone has to show next, and whether it is open now.
export const useSecret = (game: OutsiderView) => {
  const act = useAct();
  const pressOnce = useSinglePress();
  const isOnePhone = useIsOnePhone();
  const [opened, setOpened] = useState<string | null>(null);
  const { id, mine, held, seen } = game;
  const reader = playedHere(game).find(person => !seen.includes(person)) ?? null;
  const isMine = reader !== null && reader === mine?.person;
  const own = opened === reader ? mine : null;

  const open = () =>
    pressOnce(() => {
      if (reader === null) return;
      playCue("flip");
      if (isMine) setOpened(reader);
      else void act({ type: "openCard", game: id, person: reader });
    });
  const close = () =>
    pressOnce(() => {
      if (reader === null) return;
      playCue("flip");
      setOpened(null);
      void act({ type: "closeCard", game: id, person: reader });
    });
  const card = isMine ? own : held;
  return { reader, card: card?.person === reader ? card : null, isPassedOn: !isMine || isOnePhone, open, close };
};

import { useState } from "react";

import type { BluffView } from "#game/index.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

type Asked = Pick<BluffView, "order" | "guests" | "written" | "voted"> & { step: "writing" | "choosing" | "voting" };

// what: who writes or chooses on this phone next, and whether it still has to reach their hand.
export const useBluffer = ({ step, order, guests, written, voted }: Asked) => {
  const { me } = useView();
  const pressOnce = useSinglePress();
  const isOnePhone = useIsOnePhone();
  const [ready, setReady] = useState<string | null>(null);
  const done = step === "writing" ? written : voted;
  const here = me !== null && order.includes(me) ? [me, ...guests] : guests;
  const person = here.find(id => !done.includes(id)) ?? null;
  const isPassedOn = person !== null && (isOnePhone || person !== me);
  return {
    person,
    isPlayer: here.length > 0,
    isCovered: isPassedOn && ready !== person,
    isPassedOn,
    uncover: () => pressOnce(() => setReady(person)),
  };
};

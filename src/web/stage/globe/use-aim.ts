import { useEffect, useEffectEvent, useState } from "react";

import type { GlobeView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

const LAST_CALL_MS = 400;

interface Aim {
  country: string;
  at: number;
}

// what: the country that this phone points at, until it is sent as the answer.
export const useAim = ({ id, endsAt, canPlay, mine, isClosing, isRevealed }: GlobeView) => {
  const { now, subscribe, getState } = useTable();
  const act = useAct();
  const [aim, setAim] = useState<Aim | null>(null);
  const [isOnItsWay, setIsOnItsWay] = useState(false);
  const isSent = mine !== null || isOnItsWay;

  const send = async () => {
    if (aim === null || isSent || !canPlay) return;
    setIsOnItsWay(true);
    playCue("go");
    const refusal = await act({ type: "locate", ask: id, country: aim.country, at: aim.at });
    if (refusal !== null) setIsOnItsWay(false);
  };

  // why: whoever pointed at a country and only forgot the button still meant it, so it goes in before the end.
  const sendInTime = useEffectEvent(() => void send());
  useEffect(() => {
    const isEnding = () => {
      const stage = getState().view?.stage;
      return stage?.kind === "round" && stage.ask.id === id && stage.ask.isClosing;
    };
    const lastCall = window.setTimeout(() => sendInTime(), endsAt - LAST_CALL_MS - now());
    const unsubscribe = subscribe(() => {
      if (isEnding()) sendInTime();
    });
    return () => {
      window.clearTimeout(lastCall);
      unsubscribe();
    };
  }, [id, endsAt, now, subscribe, getState]);

  const point = (country: string) => {
    playCue("tap");
    setAim({ country, at: now() });
  };
  const canPoint = canPlay && !isSent && !isClosing && !isRevealed;
  return { lit: mine ?? aim?.country ?? null, isSent, send, point: canPoint ? point : undefined };
};

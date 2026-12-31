import { useState } from "react";

import type { BluffView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useLean } from "#web/stage/party/use-lean.ts";
import { useAct } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const usePickAnswer = ({ id: game }: Pick<BluffView, "id">, person: string) => {
  const act = useAct();
  const pressOnce = useSinglePress();
  const lean = useLean(game);
  const [picked, setPicked] = useState<string | null>(null);
  const choose = (answer: string) => {
    playCue("tap");
    setPicked(answer);
    lean(person, answer);
  };
  const send = () =>
    pressOnce(() => {
      if (picked === null) return;
      playCue("send");
      void act({ type: "pickAnswer", game, person, answer: picked });
    });
  return { picked, choose, send };
};

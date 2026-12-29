import { useState, type SyntheticEvent } from "react";

import { MAX_PRIZES } from "#game/index.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

const filled = (prizes: string[]) => prizes.map(prize => prize.trim()).filter(Boolean);

// what: what the host writes for the boxes that whoever wins opens at the end.
export const usePrizes = () => {
  const act = useAct();
  const { settings, stage } = useView();
  // why: the table has already seen what was in the boxes.
  const isTooLate = stage?.kind === "closing" && stage.box !== null;
  const [prizes, setPrizes] = useState(() =>
    Array.from({ length: MAX_PRIZES }, (_, place) => settings.prizes[place] ?? "")
  );
  const setPrize = (place: number, text: string) =>
    setPrizes(before => before.map((prize, at) => (at === place ? text : prize)));

  const save = async () => {
    const refusal = await act({ type: "settings", patch: { prizes: filled(prizes) } });
    if (refusal === null) say(isTooLate ? "انحفظ للتتويج الجاي" : "انحفظ", "done");
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void save();
  };
  const isSame = filled(prizes).join("\n") === settings.prizes.join("\n");
  return { prizes, setPrize, submit, isSame };
};

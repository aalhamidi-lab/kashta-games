import type { TaleView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useTale = ({ id: game, no }: TaleView) => {
  const act = useAct();
  const pressOnce = useSinglePress();
  const choose = (isTrue: boolean) =>
    pressOnce(() => {
      playCue("send");
      void act({ type: "chooseTale", game, no, isTrue });
    });
  const judge = (person: string, isTrue: boolean) =>
    pressOnce(() => {
      playCue("send");
      void act({ type: "judgeTale", game, no, person, isTrue });
    });
  const change = () => pressOnce(() => void act({ type: "changeTale", game, no }));
  const end = () => pressOnce(() => void act({ type: "endTale", game, no }));
  return { choose, judge, change, end };
};

import type { SketchView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useSketch = ({ id: game, no }: SketchView) => {
  const act = useAct();
  const pressOnce = useSinglePress();
  const knew = (person: string) =>
    pressOnce(() => {
      playCue("right");
      void act({ type: "knewSketch", game, no, person });
    });
  return {
    start: () => pressOnce(() => void act({ type: "takeTurn", game, no })),
    take: () => pressOnce(() => void act({ type: "takeCard", game, no })),
    change: () => pressOnce(() => void act({ type: "changeCard", game, no })),
    name: (isNaming: boolean) => pressOnce(() => void act({ type: "nameSketch", game, no, isNaming })),
    knew,
  };
};

import type { DialView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useDial = ({ id: game, no }: DialView) => {
  const act = useAct();
  const pressOnce = useSinglePress();
  return {
    start: () => pressOnce(() => void act({ type: "takeTurn", game, no })),
    take: () => pressOnce(() => void act({ type: "takeCard", game, no })),
    change: () => pressOnce(() => void act({ type: "changeCard", game, no })),
    // why: where the needle was left still counts when the time runs out before it is fixed.
    lean: (person: string, place: number) => void act({ type: "aim", game, no, person, place, isFinal: false }),
    fix: (person: string, place: number) =>
      pressOnce(() => {
        playCue("send");
        void act({ type: "aim", game, no, person, place, isFinal: true });
      }),
  };
};

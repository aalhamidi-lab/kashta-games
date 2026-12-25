import type { MatesView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { usePick } from "#web/stage/choice/use-pick.ts";
import { useAct, useMe } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

// what: a press guesses while the clock runs, and says what the answer was once everyone waits for it.
export const useMates = (ask: MatesView) => {
  const act = useAct();
  const me = useMe();
  const pressOnce = useSinglePress();
  const { picked, pick } = usePick(ask);
  const { id, canTell, isUntold, isRevealed, isClosing } = ask;
  const canGuess = me !== null && picked === null && !isUntold && !isRevealed && !isClosing;
  const tell = (option: number) => {
    playCue("tap");
    void act({ type: "tell", ask: id, option });
  };
  return {
    me: me?.id ?? null,
    // why: the host presses for somebody else now, and their own guess would look like the answer.
    picked: canTell ? null : picked,
    isOpen: canTell || canGuess,
    press: (option: number) => (canTell ? pressOnce(() => tell(option)) : void pick(option)),
  };
};

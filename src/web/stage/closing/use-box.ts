import { useEffect, useState, type RefObject } from "react";

import type { ClosingView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useBoxOpening } from "#web/stage/closing/use-box-opening.ts";
import { useAct } from "#web/table/use-table.ts";

// what: the box that this phone pressed, shown at once while the press travels to the table.
export const useBox = ({ id, box, openedAt }: ClosingView, rowRef: RefObject<HTMLDivElement | null>) => {
  const act = useAct();
  const { isOpening, isOpen } = useBoxOpening({ box, openedAt });
  const [pressed, setPressed] = useState<number | null>(null);
  // why: the next closing has shut boxes again, and none of them has been pressed.
  if (box !== null && pressed !== null) setPressed(null);
  const open = async (chosen: number) => {
    if (box !== null || pressed !== null) return;
    setPressed(chosen);
    playCue("tap");
    const refusal = await act({ type: "openBox", evening: id, box: chosen });
    if (refusal !== null) setPressed(null);
  };
  // why: the prize comes out under its box, and there the host's bar would hide it.
  useEffect(() => {
    if (!isOpen) return undefined;
    const gliding = window.setTimeout(() => rowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    return () => window.clearTimeout(gliding);
  }, [isOpen, rowRef]);
  return { shaking: isOpening ? box : pressed, isOpening, isOpen, open };
};

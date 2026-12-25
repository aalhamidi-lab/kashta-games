import type { ChoiceView, SureView } from "#game/index.ts";
import { counted, POINTS } from "#web/copy/arabic.ts";

interface Mine {
  picked: number | null;
  isPlaying: boolean;
}

const orderFor = (ask: ChoiceView | SureView) =>
  ask.kind === "sure" && ask.mySure !== null ? `اختر جوابك، عليه ${counted(ask.mySure, POINTS)}` : "اختر جوابك";

export const choiceStatus = (ask: ChoiceView | SureView, { picked, isPlaying }: Mine) => {
  const { isRevealed, isClosing, isMineRight } = ask;
  if (isRevealed || isClosing) return "";
  if (!isPlaying) return "";
  if (picked === null) return orderFor(ask);
  return isMineRight === false ? "غلط! انقفل عليك السؤال" : "وصل جوابك، ننتظر الباقين";
};

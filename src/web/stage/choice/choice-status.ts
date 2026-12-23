import type { ChoiceView } from "#game/index.ts";

interface Mine {
  picked: number | null;
  isPlaying: boolean;
}

export const choiceStatus = ({ isRevealed, isClosing, isMineRight }: ChoiceView, { picked, isPlaying }: Mine) => {
  if (isRevealed || isClosing) return "";
  if (!isPlaying) return "";
  if (picked === null) return "اختر جوابك";
  return isMineRight === false ? "غلط! انقفل عليك السؤال" : "وصل جوابك، ننتظر الباقين";
};

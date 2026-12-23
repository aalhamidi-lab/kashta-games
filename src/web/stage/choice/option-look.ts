import type { ChoiceView } from "#game/index.ts";
import type { IconName } from "#web/ui/icon.tsx";

const WHOLE = 100;

interface OptionLook {
  style: "picked" | "right" | "wrong" | "dim" | null;
  icon: IconName | null;
  votes: number | null;
  share: number;
}

const PLAIN: OptionLook = { style: null, icon: null, votes: null, share: 0 };

const voteLook = (counts: number[], place: number, isMine: boolean): OptionLook => {
  const all = counts.reduce((sum, count) => sum + count, 0);
  const votes = counts[place] ?? 0;
  const share = all === 0 ? 0 : Math.round((votes / all) * WHOLE);
  return { style: null, icon: isMine ? "check" : null, votes, share };
};

// what: how one option looks now, from what was picked and what is already out.
export const optionLook = (
  { counts, right, isRevealed, isMineRight }: ChoiceView,
  place: number,
  picked: number | null
): OptionLook => {
  const isMine = picked === place;
  if (counts !== null) return voteLook(counts, place, isMine);
  if (right === place) return { ...PLAIN, style: "right", icon: "check" };
  if (isMine && isMineRight === false) return { ...PLAIN, style: "wrong", icon: "close" };
  if (isRevealed) return { ...PLAIN, style: "dim" };
  if (isMine) return { ...PLAIN, style: "picked" };
  return picked === null ? PLAIN : { ...PLAIN, style: "dim" };
};

import type { ChoiceView, ClueView, MatesView, MazeView, SureView } from "#game/index.ts";
import type { IconName } from "#web/ui/icon.tsx";

const WHOLE = 100;

export const OPTION_COLORS = ["#ffc414", "#7cc8ff", "#ff8fb8", "#b6d936", "#ffab5e", "#b9a5ff"] as const;

interface OptionLook {
  style: "picked" | "right" | "wrong" | "dim" | null;
  icon: IconName | null;
  votes: number | null;
  share: number;
}

const PLAIN: OptionLook = { style: null, icon: null, votes: null, share: 0 };

const voteLook = (counts: number[], place: number, isMine: boolean): OptionLook => {
  const all = counts.reduce((sum, count) => sum + count, 0);
  // why: with one phone nobody votes on it, and a row of zeros would look like the opinion of the table.
  if (all === 0) return PLAIN;
  const votes = counts[place] ?? 0;
  return { style: null, icon: isMine ? "check" : null, votes, share: Math.round((votes / all) * WHOLE) };
};

// what: how one option looks now, from what was picked and what is already out.
export const optionLook = (
  { counts, right, isRevealed, isMineRight }: ChoiceView | ClueView | MatesView | MazeView | SureView,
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

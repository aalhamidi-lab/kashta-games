import type { Mood } from "#game/index.ts";

export const MIX_NAME = "خلطة اللمّة";

export const MOODS: { mood: Mood; label: string }[] = [
  { mood: "mixed", label: "مشكّل" },
  { mood: "lively", label: "متحمسين" },
  { mood: "calm", label: "رايقين" },
];

export const TIMES: { minutes: number; label: string }[] = [
  { minutes: 30, label: "نص ساعة" },
  { minutes: 60, label: "ساعة" },
  { minutes: 90, label: "ساعة ونص" },
  { minutes: 120, label: "ساعتين" },
];

const HOUR = 60;
export const USUAL_MINUTES = HOUR;

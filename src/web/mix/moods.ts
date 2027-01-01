import type { Mood } from "#game/index.ts";

export const MIX_NAME = "خلطة اللمّة";

export const MOODS: { mood: Mood; label: string; hint: string }[] = [
  { mood: "mixed", label: "مشكّل", hint: "من كل جو شوي" },
  { mood: "lively", label: "حماس", hint: "سباق وسرعة" },
  { mood: "calm", label: "روقان", hint: "سوالف وأسئلة على مهلكم" },
  { mood: "laughs", label: "ضحك", hint: "مقالب ورسم وتخمين بين الربع" },
];

export const TIMES: { minutes: number; label: string }[] = [
  { minutes: 15, label: "ربع ساعة" },
  { minutes: 30, label: "نص ساعة" },
  { minutes: 60, label: "ساعة" },
];

const HOUR = 60;
export const USUAL_MINUTES = HOUR;

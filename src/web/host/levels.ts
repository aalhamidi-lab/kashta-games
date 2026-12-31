import type { Segment, Settings } from "#game/index.ts";

type Level = Settings["level"];

export const LEVELS: { value: Level; label: string; hint: string }[] = [
  { value: null, label: "منوّع", hint: "من السهل والصعب، لأعمار مختلفة" },
  { value: 1, label: "سهل", hint: "يقدر عليها الصغار والكبار" },
  { value: 2, label: "متوسط", hint: "تبي لها شوي معلومات" },
  { value: 3, label: "صعب", hint: "لأهل الثقافة والاطلاع" },
];

// what: the segments whose questions carry a level.
export const LEVELED: readonly Segment[] = ["quiz", "fast", "sure", "globe"];

const DISCS = [
  "#ff8fb8",
  "#2d7ff9",
  "#ffc414",
  "#7cc8ff",
  "#b6d936",
  "#ffc414",
  "#7a5cf5",
  "#7cc8ff",
  "#e5322d",
  "#ffc414",
  "#b6d936",
  "#2d7ff9",
  "#ff8a1f",
  "#ff8fb8",
  "#2d7ff9",
  "#ff8fb8",
] as const;

// what: the color behind each character, picked so its drawing stands out.
export const discFor = (face: number) => DISCS[face] ?? DISCS[0];

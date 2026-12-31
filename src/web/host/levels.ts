import type { Segment, Settings } from "#game/index.ts";
import { EVENING_LEVEL, SEGMENT_LEVEL } from "#web/copy/levels.ts";

type Level = Settings["level"];

export const LEVELS: { value: Level; label: string }[] = [
  { value: null, label: "منوّع" },
  { value: 1, label: "سهل" },
  { value: 2, label: "متوسط" },
  { value: 3, label: "صعب" },
];

export const LEVEL_LABEL = "مستوى الصعوبة";

const hintsOf = (segment: Segment | null) =>
  segment === null || segment === "idle" || segment === "closing" ? EVENING_LEVEL : SEGMENT_LEVEL[segment];

// what: what a level feels like in a segment, or in a whole evening when there is none.
export const levelHint = (level: Level, segment: Segment | null) => {
  const { mixed, easy, medium, hard } = hintsOf(segment);
  return level === null ? mixed : { 1: easy, 2: medium, 3: hard }[level];
};

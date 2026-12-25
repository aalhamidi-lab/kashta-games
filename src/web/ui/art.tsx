import type { Segment } from "#game/index.ts";

type Mood = "hello" | "cheer" | "oops";

export type ArtName =
  | `character-${number}`
  | `segment-${Segment}`
  | `mascot-${Mood}`
  | "logo"
  | "logo-line"
  | "badge"
  | "balloon"
  | "box-body"
  | "box-lid"
  | "cloud"
  | "crown"
  | "ladle"
  | "maze-date"
  | "maze-lizard"
  | "maze-scorpion"
  | "pot-back"
  | "pot-front";

interface ArtProps {
  name: ArtName;
  className?: string | undefined;
  label?: string;
}

export const Art = ({ name, className, label }: ArtProps) =>
  label === undefined ? (
    <svg aria-hidden="true" className={className}>
      <use href={`#${name}`} />
    </svg>
  ) : (
    <svg role="img" aria-label={label} className={className}>
      <use href={`#${name}`} />
    </svg>
  );

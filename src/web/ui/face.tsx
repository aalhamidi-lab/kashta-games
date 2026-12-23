import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/face.module.css";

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

interface FaceProps {
  face: number;
  size?: number;
  isAway?: boolean;
}

export const Face = ({ face, size = 48, isAway = false }: FaceProps) => (
  <span
    className={cx(styles.face, isAway && styles.away)}
    style={{ "--disc": DISCS[face] ?? DISCS[0], "--face-size": `${size}px` }}
  >
    <Art name={`character-${face}`} />
  </span>
);

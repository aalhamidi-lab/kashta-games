import { discFor } from "#web/art/discs.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/face.module.css";

interface FaceProps {
  face: number;
  size?: number;
  isAway?: boolean;
}

export const Face = ({ face, size = 48, isAway = false }: FaceProps) => (
  <span
    className={cx(styles.face, isAway && styles.away)}
    style={{ "--disc": discFor(face), "--face-size": `${size}px` }}
  >
    <Art name={`character-${face}`} />
  </span>
);

import { discFor } from "#web/art/discs.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/face.module.css";

interface FaceProps {
  face: number;
  // what: in pixels. Without it the face takes the size of the place it stands in, --face-size.
  size?: number | undefined;
  isAway?: boolean;
  // what: whoever everyone listens to or waits for moves a little.
  isLively?: boolean;
}

export const Face = ({ face, size, isAway = false, isLively = false }: FaceProps) => (
  <span
    className={cx(styles.face, isAway && styles.away, isLively && styles.lively)}
    style={{ "--disc": discFor(face), "--face-size": size === undefined ? undefined : `${size}px` }}
  >
    <Art name={`character-${face}`} />
  </span>
);

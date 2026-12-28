import { Face } from "#web/ui/face.tsx";

import styles from "#web/ui/person-mark.module.css";

interface PersonMarkProps {
  name: string;
  face: number;
  isPlain: boolean;
  isAway?: boolean;
  // what: in pixels, as in Face.
  size?: number | undefined;
}

export const PersonMark = ({ name, face, isPlain, isAway = false, size }: PersonMarkProps) =>
  isPlain ? (
    <span
      aria-hidden="true"
      className={styles.letter}
      style={{ "--face-size": size === undefined ? undefined : `${size}px` }}
    >
      {Array.from(name)[0]}
    </span>
  ) : (
    <Face face={face} size={size} isAway={isAway} />
  );

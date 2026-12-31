import { SHAPES, type DishView } from "#game/index.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/dish/keys.module.css";

interface KeyProps {
  letter: string;
  ask: Pick<DishView, "given" | "tries">;
  isPicked: boolean;
  onPick: (() => void) | null;
}

const RARE = "ٱ";

const lookOf = ({ given, tries }: KeyProps["ask"], letter: string) => {
  if (given.includes(letter)) return "right";
  const found = tries.find(one => one.letter === letter);
  if (found === undefined) return null;
  return found.isRight ? "right" : "wrong";
};

const SPOKEN = { right: "صح", wrong: "مو فيها" };

export const Key = ({ letter, ask, isPicked, onPick }: KeyProps) => {
  const look = lookOf(ask, letter);
  // why: whoever looks for a hamza or a final ta has to see which key opens it.
  const shapes = (SHAPES.get(letter) ?? []).filter(shape => shape !== RARE).join(" ");
  return (
    <button
      type="button"
      className={cx(
        styles.key,
        shapes !== "" && styles.shaped,
        look !== null && styles[look],
        isPicked && styles.picked
      )}
      aria-label={look === null ? letter : `${letter}، ${SPOKEN[look]}`}
      disabled={onPick === null || look !== null}
      onClick={() => onPick?.()}
    >
      {letter}
      {shapes !== "" && <small className={styles.shapes}>{shapes}</small>}
    </button>
  );
};

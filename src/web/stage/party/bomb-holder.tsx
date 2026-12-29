import type { BombView } from "#game/index.ts";
import { bombHint, holderText } from "#web/stage/party/bomb-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/bomb.module.css";

interface BombHolderProps {
  bomb: BombView;
  // why: everyone else watches it here, and whoever has to answer needs the room for the question.
  isSmall?: boolean;
  // what: a television speaks to the whole room, and never to the person whose browser it runs in.
  isRoom?: boolean;
}

export const BombHolder = ({ bomb, isSmall = false, isRoom = false }: BombHolderProps) => {
  const { people, me } = useView();
  const seen = { people, me: isRoom ? null : me };
  const { step, holder, right } = bomb;
  // why: whoever holds it knows, but where one phone goes around somebody has to look for its owner.
  const isForAnother = isSmall && holder !== seen.me;
  return (
    <div
      className={cx(
        styles.holder,
        isSmall && styles.small,
        step === "boom" && styles.boomed,
        isForAnother && styles.passed
      )}
      data-step={right === null ? step : "wrong"}
    >
      <span className={styles.bomb}>
        <Art name={step === "boom" ? "boom" : "segment-bomb"} className={styles.art} />
      </span>
      <span key={holder} className={styles.face}>
        <Face face={people.find(({ id }) => id === holder)?.face ?? 0} />
      </span>
      <h2 className={styles.title}>{holderText(bomb, seen)}</h2>
      <p className={styles.hint}>{bombHint(bomb, seen)}</p>
    </div>
  );
};

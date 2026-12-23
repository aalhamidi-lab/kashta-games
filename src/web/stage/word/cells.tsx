import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/word/word-stage.module.css";

type Letter = string | null;

const gapsIn = (cells: Letter[]) => cells.filter(letter => letter === " ").length;

// what: the word's parts, so a long answer breaks between its words and never inside one.
const partsOf = (cells: Letter[]) => {
  const placed = cells.map((letter, place) => ({ letter, place, part: gapsIn(cells.slice(0, place)) }));
  return Array.from({ length: gapsIn(cells) + 1 }, (_, part) =>
    placed.filter(cell => cell.part === part && cell.letter !== " ")
  );
};

const spoken = (cells: Letter[]) => cells.map(letter => letter ?? "ـ").join(" ");

export const Cells = ({ cells }: { cells: Letter[] }) => {
  const parts = partsOf(cells);
  const longest = Math.max(...parts.map(part => part.length));
  return (
    <div role="img" aria-label={`الكلمة: ${spoken(cells)}`} className={styles.cells} style={{ "--letters": longest }}>
      {parts.map(part => (
        <span key={part[0]?.place} className={styles.part}>
          {part.map(({ letter, place }) => (
            <span key={`${place}${letter ?? ""}`} className={cx(styles.cell, letter !== null && styles.open)}>
              {letter}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
};

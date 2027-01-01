import { useState } from "react";

import type { SketchView } from "#game/index.ts";
import { Guessers } from "#web/stage/party/guessers.tsx";
import { Paper } from "#web/stage/sketch/paper.tsx";
import { PenTools } from "#web/stage/sketch/pen-tools.tsx";
import { usePen } from "#web/stage/sketch/use-pen.ts";
import { useSketch } from "#web/stage/sketch/use-sketch.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/sketch/sketch.module.css";

// what: the paper in the hand of whoever draws, with the word that the others look for.
export const SketchBoard = ({ sketch }: { sketch: SketchView }) => {
  const { people, isOnePhone } = useView();
  const { knew, change } = useSketch(sketch);
  // why: around one phone everyone looks at this page, so the word shows only until the first line.
  const [isOpen, setIsOpen] = useState(!isOnePhone);
  const { pen, ...tools } = usePen(sketch.paper, () => setIsOpen(!isOnePhone));
  // why: all the names and a paper large enough to draw on do not fit together on a small phone.
  const [isNaming, setIsNaming] = useState(false);
  const guessers = people.filter(({ id, isGone }) => !isGone && id !== sketch.artist);
  if (isNaming) {
    return (
      <div className={styles.naming}>
        <Guessers people={guessers} onGot={knew} />
        <Button onClick={() => setIsNaming(false)}>ارجع للرسم</Button>
      </div>
    );
  }
  return (
    <div className={cx(styles.board, isOnePhone && styles.shared)}>
      <div className={styles.wordRow}>
        {isOnePhone && (
          <Button size="small" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? "خبّ الكلمة" : "شوف كلمتك لحالك"}
          </Button>
        )}
        {isOpen && <h2 className={styles.word}>{sketch.word}</h2>}
        {isOpen && sketch.mayChange && (
          <Button size="small" onClick={change}>
            غيّرها
          </Button>
        )}
      </div>
      <Paper paper={sketch.paper} label="ارسم هنا" pen={pen} />
      <PenTools {...tools} />
      {isOnePhone && (
        <Button tone="ink" size="big" isWide onClick={() => setIsNaming(true)}>
          أحد عرفها!
        </Button>
      )}
    </div>
  );
};

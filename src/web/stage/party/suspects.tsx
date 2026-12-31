import { useState } from "react";

import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/suspects.module.css";

// why: with more than nine the last row would hide behind the button on most phones.
const FEW = 9;

interface SuspectsProps {
  voter: string;
  order: string[];
  onVote: (suspect: string) => void;
  onLean: (suspect: string) => void;
}

export const Suspects = ({ voter, order, onVote, onLean }: SuspectsProps) => {
  const { people } = useView();
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (id: string) => {
    setPicked(id);
    onLean(id);
  };
  const others = people.filter(({ id, isGone }) => !isGone && id !== voter && order.includes(id));
  return (
    <>
      <h2 className={styles.title}>مين برا السالفة؟</h2>
      <div className={cx(styles.grid, others.length > FEW && styles.many)} role="group" aria-label="المشتبه فيهم">
        {others.map(({ id, name, face }) => (
          <button key={id} type="button" className={styles.one} aria-pressed={picked === id} onClick={() => pick(id)}>
            <Face face={face} />
            <span className={styles.name}>{name}</span>
          </button>
        ))}
      </div>
      <Button
        tone="ink"
        size="big"
        isWide
        disabled={picked === null}
        className={styles.confirm}
        onClick={() => picked !== null && onVote(picked)}
      >
        {picked === null ? "اختر واحد" : `أشك في ${nameOf(people, picked)}`}
      </Button>
    </>
  );
};

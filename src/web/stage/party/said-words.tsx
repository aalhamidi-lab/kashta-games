import type { Said } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/party/said-words.module.css";

const NOTE = { passed: "ما انعرفت", banned: "انقالت ممنوعة", left: "خلص الوقت" } as const;
const LATEST = 3;

interface SaidWordsProps {
  said: Said[];
  // why: while someone still describes there is room for the latest words alone.
  isLive?: boolean;
}

export const SaidWords = ({ said, isLive = false }: SaidWordsProps) => {
  const { people } = useView();
  const shown = isLive ? said.slice(-LATEST) : said;
  return shown.length === 0 ? null : (
    <ul className={styles.words} aria-label="الكلمات">
      {shown.map(({ card, word, result, by }) => (
        <li key={card} className={cx(styles.one, result === "got" && styles.got)}>
          <b>{word}</b>
          <span>{result === "got" ? nameOf(people, by ?? "") : NOTE[result]}</span>
        </li>
      ))}
    </ul>
  );
};

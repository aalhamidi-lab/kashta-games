import type { PersonView, SearchView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { namesOf } from "#web/stage/awards.ts";
import { HiddenBoard } from "#web/stage/search/hidden-board.tsx";
import { SearchBoard } from "#web/stage/search/search-board.tsx";
import { SearchWords } from "#web/stage/search/search-words.tsx";
import { useSearch } from "#web/stage/search/use-search.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/search/search-stage.module.css";
import stage from "#web/stage/stage.module.css";

const statusOf = (
  { canPlay, isHidden, player, words, done, waiting }: SearchView,
  found: number,
  people: PersonView[]
) => {
  const [seeker] = namesOf(people, [player ?? ""]);
  // why: where the letters are hidden, the place of the letters says so.
  if (isHidden) return "";
  if (!canPlay) return seeker === undefined ? "" : `${seeker} يدوّر الحين`;
  if (found < words.length && done.length > 1 && waiting.length === 1) return "ما بقى إلا أنت، عجّل!";
  if (found === 0) return "اسحب إصبعك على الكلمة";
  if (found < words.length) return `لقيت ${arabicNumber(found)} من ${arabicNumber(words.length)}`;
  return player === null ? "لقيتها كلها! ننتظر الباقين" : "لقيتها كلها!";
};

export const SearchStage = ({ ask }: { ask: SearchView }) => {
  const { people } = useView();
  const { kept, line, miss, hands } = useSearch(ask);
  const { canPlay, isRevealed, isClosing, mine, topic } = ask;
  const isOpen = canPlay && !isRevealed && !isClosing;
  const found = new Set([...mine, ...kept.keys()]).size;
  return (
    <>
      <div className={cx(stage.card, styles.card)}>
        <h2 className={styles.topic}>{topic}</h2>
        <SearchWords ask={ask} kept={kept} />
      </div>
      <div className={cx(stage.played, stage.answer, styles.square)} data-answer={isRevealed ? "" : undefined}>
        {ask.isHidden ? (
          <HiddenBoard player={ask.player} />
        ) : (
          <SearchBoard ask={ask} kept={kept} {...(isOpen && { line, miss, hands })} />
        )}
      </div>
      {!isRevealed && <p className={stage.status}>{statusOf(ask, found, people)}</p>}
    </>
  );
};

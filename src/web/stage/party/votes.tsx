import type { OutsiderView } from "#game/index.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";
import { nameOf, suspicions } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/party/votes.module.css";

// what: who suspected whom. The television draws it with sizes of its own.
export const Votes = ({ game }: { game: OutsiderView }) => {
  const { people } = useView();
  const all = suspicions(game);
  return all.length === 0 ? null : (
    <ul className={styles.votes} aria-label="مين شك في مين">
      {all.map(({ suspect, voters }) => (
        <li key={suspect} className={cx(styles.one, suspect === game.outsider && styles.right)}>
          <b>{`الأصوات على ${nameOf(people, suspect)}:`}</b>
          <span>{inWords(namesOf(people, voters))}</span>
        </li>
      ))}
      <li className={styles.note}>صوت اللي برا السالفة ما ينحسب</li>
    </ul>
  );
};

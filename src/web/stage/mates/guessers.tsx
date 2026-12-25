import type { MatesView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { inWords } from "#web/stage/awards.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/mates/guessers.module.css";

const MOST = 4;

// what: whoever thought it would be this one, beside it once the answer is out.
export const Guessers = ({ ask, place }: { ask: MatesView; place: number }) => {
  const { people } = useView();
  const who = people.filter(({ id }) => ask.guesses[id] === place);
  const shown = who.length > MOST ? who.slice(0, MOST - 1) : who;
  return who.length === 0 ? null : (
    <span className={styles.who}>
      <span className="hiddenText">{`توقعها ${inWords(who.map(({ name }) => name))}`}</span>
      {shown.map(({ id, face }) => (
        <Face key={id} face={face} />
      ))}
      {who.length > shown.length && <b className={styles.rest}>{`+${arabicNumber(who.length - shown.length)}`}</b>}
    </span>
  );
};

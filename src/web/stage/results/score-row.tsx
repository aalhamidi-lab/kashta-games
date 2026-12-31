import type { PersonView } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { GainMark } from "#web/stage/results/gain-mark.tsx";
import { isWinner, type Standing } from "#web/stage/results/standings.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";
import { useCounted } from "#web/ui/use-counted.ts";

import styles from "#web/stage/results/score-label.module.css";

interface ScoreRowProps {
  standing: Standing;
  gain: number;
  story: string | null;
  // what: how many rows come in before this one.
  turn: number;
}

const countsFrom = ({ points, held }: PersonView, gain: number, isCounted: boolean) =>
  held > 0 && !isCounted ? points : Math.max(0, points - gain);

export const ScoreRow = ({ standing, gain, story, turn }: ScoreRowProps) => {
  const { isSolo } = useTable();
  const { me, laps, segment } = useView();
  const { person, place } = standing;
  const { id, name, face, points, held, isGone, hasPhone, isHere } = person;
  const isFirst = isWinner(standing);
  const isCounted = gain > 0 && !laps.some(lap => lap.segment === segment);
  const counted = useCounted(points, countsFrom(person, gain, isCounted));
  return (
    <li
      className={cx(styles.row, isFirst && styles.winner, isGone && styles.gone)}
      style={{ "--turn": turn }}
      data-row={id}
    >
      <span className={styles.place}>{place !== null && arabicNumber(place)}</span>
      <span className={styles.face}>
        {isFirst && <Art name="crown" className={styles.crown} />}
        <Face face={face} isAway={isGone || (hasPhone && !isHere)} />
      </span>
      <span className={styles.name}>
        {name}
        {id === me && !isSolo && <small>أنت</small>}
        {story !== null && <small>{story}</small>}
        {isGone && <small>خارج اللعبة</small>}
      </span>
      <span className={styles.score}>
        <span className={styles.points}>{scoreText(counted)}</span>
        <GainMark gain={gain} held={held} isCounted={isCounted} />
      </span>
    </li>
  );
};

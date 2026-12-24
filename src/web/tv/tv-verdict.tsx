import type { AskView, PersonView, RoundKind } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { nobodyText, signed } from "#web/stage/awards.ts";
import { useVerdictSound, type Mood } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-people.module.css";

const MOST_SHOWN = 7;

const titleFor = (segment: RoundKind, isWon: boolean, people: PersonView[]) => {
  if (segment === "poll") return "هذي آراءكم! يلا، كل واحد يقول ليش";
  if (segment === "balloons") return isWon ? "الحصيلة" : "ما أحد جمع نقاط";
  return isWon ? "اللي جابها صح" : nobodyText(people);
};

const moodFor = (segment: RoundKind, isWon: boolean): Mood => {
  if (segment === "poll") return "hello";
  return isWon ? "cheer" : "oops";
};

// what: the end of a question: who took the points.
export const TvVerdict = ({ ask, segment }: { ask: AskView; segment: RoundKind }) => {
  const { people } = useView();
  const winners = ask.awards.flatMap(({ person, points }) => {
    const found = people.find(({ id }) => id === person);
    return found === undefined ? [] : [{ ...found, points }];
  });
  const shown = winners.length > MOST_SHOWN ? winners.slice(0, MOST_SHOWN - 1) : winners;
  const rest = winners.length - shown.length;
  useVerdictSound(moodFor(segment, winners.length > 0));
  return (
    <div role="status" className={styles.strip}>
      <p className={styles.title}>{titleFor(segment, winners.length > 0, people)}</p>
      {shown.map(({ id, name, face, points }) => (
        <div key={id} className={styles.one}>
          <span className={styles.face}>
            <Face face={face} />
            <span className={styles.gain}>{signed(points)}</span>
          </span>
          <span className={styles.name}>{name}</span>
        </div>
      ))}
      {rest > 0 && <p className={styles.title}>{`و${arabicNumber(rest)} غيرهم`}</p>}
    </div>
  );
};

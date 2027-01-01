import { isHuntKind, NEAR_POINTS, type AskView, type GameView, type RoundKind } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { nobodyText } from "#web/stage/awards.ts";
import { dishWords } from "#web/stage/dish/dish-words.ts";
import { nobodyGuessedOnTv } from "#web/stage/mates/mates-words.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { useVerdictSound, type Mood } from "#web/stage/use-verdict-sound.ts";
import { pollText, pollTitle } from "#web/stage/verdict-words.ts";
import { useView } from "#web/table/use-table.ts";
import { TvWinner } from "#web/tv/tv-winner.tsx";

import styles from "#web/tv/tv-people.module.css";

const MOST_SHOWN = 7;

type Table = Pick<GameView, "people" | "isOnePhone">;

const WON_TITLE = new Map<RoundKind, string>([
  ["mates", "اللي توقعها صح"],
  ["recall", "أخذوا نقاط"],
  ["search", "الحصيلة"],
]);

// why: nearly everyone finds something in these, so the title speaks of points and not of being right.
const FOR_POINTS: ReadonlySet<RoundKind> = new Set(["recall", "search"]);

const titleFor = (segment: RoundKind, points: number[], { people, isOnePhone }: Table) => {
  const isWon = points.length > 0;
  if (segment === "poll") return `${pollTitle(people, isOnePhone)}! ${pollText(people)}`;
  if (isHuntKind(segment)) return isWon ? "الحصيلة" : "ما أحد جمع نقاط";
  if (points.some(gain => gain < 0)) return "النتيجة";
  if (points.some(gain => gain === NEAR_POINTS) && segment === "globe") return "اللي صابوا أو قرّبوا";
  if (isWon) return WON_TITLE.get(segment) ?? "اللي جابها صح";
  return FOR_POINTS.has(segment) && !isOnePhone ? "ما أحد أخذ نقاط" : nobodyText(isOnePhone);
};

const moodFor = (segment: RoundKind, isWon: boolean): Mood => {
  if (segment === "poll") return "hello";
  return isWon ? "cheer" : "oops";
};

const endFor = (ask: AskView, segment: RoundKind, points: number[], table: Table) => {
  const mood = moodFor(
    segment,
    points.some(gain => gain > 0)
  );
  const isMissed = ask.kind === "mates" && points.length === 0;
  return { mood, title: isMissed ? nobodyGuessedOnTv(ask) : titleFor(segment, points, table) };
};

// what: the end of a question: who took the points.
export const TvVerdict = ({ ask, segment }: { ask: AskView; segment: RoundKind }) => {
  const view = useView();
  const { people } = view;
  const winners = ask.awards.flatMap(({ person, points }) => {
    const found = people.find(({ id }) => id === person);
    return found === undefined ? [] : [{ ...found, points }];
  });
  const shown = winners.length > MOST_SHOWN ? winners.slice(0, MOST_SHOWN - 1) : winners;
  const rest = winners.length - shown.length;
  const gains = winners.map(({ points }) => points);
  const { mood, title } = ask.kind === "dish" ? dishWords(ask, people) : endFor(ask, segment, gains, view);
  useVerdictSound(mood, isWithoutFaces(ask));
  return (
    <div role="status" className={styles.strip}>
      <p className={styles.title}>{title}</p>
      {shown.map(person => (
        <TvWinner key={person.id} person={person} points={person.points} isPlain={isWithoutFaces(ask)} />
      ))}
      {rest > 0 && <p className={styles.title}>{`و${arabicNumber(rest)} غيرهم`}</p>}
    </div>
  );
};

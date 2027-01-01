import {
  LATER_LINE_POINTS,
  RECALL_POINTS,
  WORD_TRIES,
  type AskView,
  type DishView,
  type GlobeView,
  type HuntView,
  type MatesView,
  type PersonView,
  type RecallView,
  type SameView,
  type SearchView,
  type RoundKind,
  type SureView,
} from "#game/index.ts";
import { arabicNumber, counted, POINTS, type CountedNoun } from "#web/copy/arabic.ts";
import { inWords, namesOf, nobodyText, pointsOf } from "#web/stage/awards.ts";
import { isAlone } from "#web/table/one-phone.ts";

export interface VerdictWords {
  mood: "hello" | "cheer" | "oops";
  title: string;
  detail: string;
}

// what: every question with one answer. What is hit for points, or has no answer at all, ends in its own words.
export type AnswerView = Exclude<AskView, HuntView | SameView>;

export type WrittenView = Exclude<AnswerView, DishView | GlobeView | MatesView | SearchView | SureView>;

type Outcome = "won" | "after" | "late" | "wrong" | "missed" | "watched";

interface Around {
  people: PersonView[];
  me: string | null;
  segment: RoundKind;
  isOnePhone: boolean;
}

const LONGEST_LIST = 32;

const TITLE: Record<Outcome, string> = {
  won: "كفو عليك!",
  after: "صح، وسبقوك",
  late: "صح، بس سبقوك",
  wrong: "ما صابت",
  missed: "فاتك السؤال",
  watched: "انكشف الجواب",
};

// why: the verdict lies over the question, so a long list of names becomes a number.
export const winnersText = (names: string[]) => {
  const list = inWords(names);
  return names.length > 1 && list.length > LONGEST_LIST
    ? `${arabicNumber(names.length)} جابوها صح`
    : `اللي جابها صح: ${list}`;
};

// why: nearly everyone remembers something, so the line speaks of points and not of being right.
const detailFor = (ask: WrittenView, names: string[], isOnePhone: boolean) => {
  if (names.length === 0) return ask.kind === "recall" && !isOnePhone ? "ما أحد أخذ نقاط" : nobodyText(isOnePhone);
  return ask.kind === "recall" ? `أخذوا نقاط: ${inWords(names)}` : winnersText(names);
};

const PICKED: ReadonlySet<WrittenView["kind"]> = new Set(["choice", "clue", "recall"]);
const isPicked = (ask: WrittenView): ask is Extract<WrittenView, { kind: "choice" | "clue" | "recall" }> =>
  PICKED.has(ask.kind);

const didTry = (ask: WrittenView) => {
  if (isPicked(ask)) return ask.mine !== null;
  return ask.kind === "word" ? ask.triesLeft < WORD_TRIES : ask.isMineRight !== null;
};

const isRightButLate = (ask: WrittenView) => "isMineRight" in ask && ask.isMineRight === true;

// why: whoever put it right after somebody else takes less, and without a word would think the points were lost.
const isAfterFirst = (ask: WrittenView, me: string) =>
  (ask.kind === "line" || ask.kind === "land") && pointsOf(ask, me) === LATER_LINE_POINTS;

const FASTER: CountedNoun = { one: "واحد", two: "اثنين", few: "أشخاص", many: "شخص" };
const afterTitle = ({ awards }: WrittenView, me: string | null) =>
  `صح، وسبقك ${counted(
    Math.max(
      1,
      awards.findIndex(({ person }) => person === me)
    ),
    FASTER
  )}`;

const firstText = ({ awards }: WrittenView, people: PersonView[]) => {
  const [first] = awards;
  if (first === undefined) return "";
  return `الأول ${inWords(namesOf(people, [first.person]))}، وله ${counted(first.points, POINTS)}`;
};

const outcomeFor = (ask: WrittenView, me: string | null): Outcome => {
  if (me === null) return "watched";
  if (isAfterFirst(ask, me)) return "after";
  if (pointsOf(ask, me) > 0) return "won";
  if (isRightButLate(ask)) return "late";
  return didTry(ask) ? "wrong" : "missed";
};

const MOOD = { won: "cheer", after: "cheer", late: "hello", wrong: "oops", missed: "oops", watched: "hello" } as const;

export const pollText = (people: PersonView[]) =>
  isAlone({ people }) ? "وش اللي خلاك تختاره؟" : "ونختار واحد منكم يقول ليش";

export const pollTitle = (people: PersonView[], isOnePhone: boolean) => {
  if (isAlone({ people })) return "هذا رأيك";
  return isOnePhone ? "سمعنا آراءكم" : "هذي آراءكم";
};

const recallTitle = ({ mine, points, count }: RecallView, outcome: Outcome) => {
  if (outcome !== "won" || mine === null) return TITLE[outcome];
  return points === count * RECALL_POINTS ? "ذاكرتك حديد!" : "تذكّرت بعضها";
};

const titleFor = (ask: WrittenView, outcome: Outcome, me: string | null) => {
  if (outcome === "after") return afterTitle(ask, me);
  return ask.kind === "recall" ? recallTitle(ask, outcome) : TITLE[outcome];
};

// what: the line that ends a question: what happened to me, and who took the points.
export const verdictWords = (ask: WrittenView, { people, me, segment, isOnePhone }: Around): VerdictWords => {
  // why: on one phone the answers are said out loud, so there are no votes to show.
  if (segment === "poll") return { mood: "hello", title: pollTitle(people, isOnePhone), detail: pollText(people) };
  const isEmpty = people.every(({ isGone }) => isGone);
  if (isOnePhone && isEmpty)
    return { mood: "hello", title: TITLE.watched, detail: "ضيفوا أسماءكم من «الإدارة» وتنحسب النقاط" };

  const names = namesOf(
    people,
    ask.awards.map(({ person }) => person)
  );
  const outcome = outcomeFor(ask, me);
  return {
    mood: MOOD[outcome],
    title: titleFor(ask, outcome, me),
    detail: outcome === "after" ? firstText(ask, people) : detailFor(ask, names, isOnePhone),
  };
};

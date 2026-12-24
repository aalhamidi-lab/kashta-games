import type { BalloonsView, PersonView } from "#game/index.ts";
import { arabicNumber, counted, MISTAKES, POINTS } from "#web/copy/arabic.ts";
import { inWords, namesOf, pointsOf } from "#web/stage/awards.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";

interface Around {
  people: PersonView[];
  me: string | null;
  // what: whoever plays after this one, when one phone goes around.
  next: string | undefined;
}

const MOST_NAMES = 2;

const bestText = ({ awards }: BalloonsView, { people, me }: Around) => {
  const [first] = awards;
  if (first === undefined) return "ما أحد جمع نقاط";
  const best = awards.filter(({ points }) => points === first.points).map(({ person }) => person);
  const points = counted(first.points, POINTS);
  if (best.length === 1 && best[0] === me) return "وأنت الأعلى!";
  const names = namesOf(people, best);
  return names.length > MOST_NAMES
    ? `${arabicNumber(names.length)} تعادلوا، ومع كل واحد ${points}`
    : `الأعلى: ${inWords(names)}، ${points}`;
};

const foundText = ({ mine, rightCount }: BalloonsView) => {
  const found = mine.filter(({ isRight }) => isRight).length;
  const mistakes = mine.length - found;
  if (found === 0) return "ولا بالون صح";
  // why: praise for popping everything in sight would sound like a joke on whoever played clean.
  if (mistakes > 0) return `${arabicNumber(found)} صح و${counted(mistakes, MISTAKES)}`;
  return found === rightCount ? "كلها صح!" : `${arabicNumber(found)} صح من ${arabicNumber(rightCount)}`;
};

const turnWords = (ask: BalloonsView, { people, me, next }: Around): VerdictWords => {
  const [name = "اللاعب"] = namesOf(people, [ask.player ?? ""]);
  const [nextName] = namesOf(people, [next ?? ""]);
  return {
    mood: pointsOf(ask, ask.player) > 0 ? "cheer" : "oops",
    title: ask.player === me ? foundText(ask) : `${name}: ${foundText(ask)}`,
    detail: nextName === undefined ? "خلصت الأدوار، باقي النتائج" : `الدور الجاي: ${nextName}`,
  };
};

// what: the line that ends a sky: what I popped, and who popped the most or who is next.
export const skyWords = (ask: BalloonsView, around: Around): VerdictWords => {
  if (ask.player !== null) return turnWords(ask, around);
  if (!ask.canPlay) return { mood: "hello", title: "طارت البالونات", detail: bestText(ask, around) };

  const isPaid = pointsOf(ask, around.me) > 0;
  const hasFound = ask.mine.some(({ isRight }) => isRight);
  return {
    mood: isPaid ? "cheer" : "oops",
    title: foundText(ask),
    detail: hasFound && !isPaid ? "بس الغلط أكل نقاطك" : bestText(ask, around),
  };
};

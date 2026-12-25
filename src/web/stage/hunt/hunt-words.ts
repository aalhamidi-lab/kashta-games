import type { HuntView, PersonView } from "#game/index.ts";
import { arabicNumber, counted, MISTAKES, POINTS } from "#web/copy/arabic.ts";
import { inWords, namesOf, pointsOf } from "#web/stage/awards.ts";
import { foundIn } from "#web/stage/hunt/hunt-view.ts";
import { afterTurn } from "#web/stage/turn/turn-call.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";

interface Around {
  people: PersonView[];
  me: string | null;
  // what: whoever plays after this one, when one phone goes around.
  next: string | undefined;
}

const MOST_NAMES = 2;

const NONE = { balloons: "ولا بالون صح", whack: "ولا ضربة صح" } as const;
const OVER = { balloons: "طارت البالونات", whack: "خلص الجلد" } as const;

const bestText = ({ awards }: HuntView, { people, me }: Around) => {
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

const foundText = (ask: HuntView) => {
  const found = foundIn(ask);
  const mistakes = ask.mine.length - found;
  if (found === 0) return NONE[ask.kind];
  // why: praise for hitting everything in sight would sound like a joke on whoever played clean.
  if (mistakes > 0) return `${arabicNumber(found)} صح و${counted(mistakes, MISTAKES)}`;
  return found === ask.rightCount ? "كلها صح!" : `${arabicNumber(found)} صح من ${arabicNumber(ask.rightCount)}`;
};

const turnWords = (ask: HuntView, { people, me, next }: Around): VerdictWords => {
  const [name = "اللاعب"] = namesOf(people, [ask.player ?? ""]);
  return {
    mood: pointsOf(ask, ask.player) > 0 ? "cheer" : "oops",
    title: ask.player === me ? foundText(ask) : `${name}: ${foundText(ask)}`,
    detail: afterTurn(people, next),
  };
};

// what: the line that ends a hunt: how I did, and who has the most or who is next.
export const huntWords = (ask: HuntView, around: Around): VerdictWords => {
  if (ask.player !== null) return turnWords(ask, around);
  if (!ask.canPlay) return { mood: "hello", title: OVER[ask.kind], detail: bestText(ask, around) };

  const isPaid = pointsOf(ask, around.me) > 0;
  return {
    mood: isPaid ? "cheer" : "oops",
    title: foundText(ask),
    detail: foundIn(ask) > 0 && !isPaid ? "بس الغلط أكل نقاطك" : bestText(ask, around),
  };
};

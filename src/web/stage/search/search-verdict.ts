import type { PersonView, SearchView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";
import { afterTurn } from "#web/stage/turn/turn-call.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";

interface Around {
  people: PersonView[];
  me: string | null;
  // what: whoever plays after this one, when one phone goes around.
  next: string | undefined;
}

const MOST_NAMES = 2;

export const foundText = ({ mine, words }: SearchView) => {
  if (mine.length === 0) return "ما لقيت شي";
  return mine.length === words.length
    ? "لقيتها كلها!"
    : `لقيت ${arabicNumber(mine.length)} من ${arabicNumber(words.length)}`;
};

const theirText = ({ mine, words }: SearchView) =>
  mine.length === 0 ? "ولا كلمة" : `${arabicNumber(mine.length)} من ${arabicNumber(words.length)}`;

const bestText = ({ awards }: SearchView, { people, me }: Around) => {
  const [first] = awards;
  if (first === undefined) return "ما أحد جمع نقاط";
  const best = awards.filter(({ points }) => points === first.points).map(({ person }) => person);
  if (best.length === 1 && best[0] === me) return "وأنت الأعلى!";
  const points = counted(first.points, POINTS);
  const names = namesOf(people, best);
  return names.length > MOST_NAMES
    ? `${arabicNumber(names.length)} تعادلوا، ومع كل واحد ${points}`
    : `الأعلى: ${inWords(names)}، ${points}`;
};

// what: the line that ends a grid: how many words I found, and who has the most or who is next.
export const searchVerdict = (ask: SearchView, around: Around): VerdictWords => {
  const mood = ask.mine.length > 0 ? "cheer" : "oops";
  if (ask.player !== null) {
    const [name = "اللاعب"] = namesOf(around.people, [ask.player]);
    const title = ask.player === around.me ? foundText(ask) : `${name}: ${theirText(ask)}`;
    return { mood, title, detail: afterTurn(around.people, around.next) };
  }
  const detail = bestText(ask, around);
  return ask.canPlay ? { mood, title: foundText(ask), detail } : { mood: "hello", title: "خلص الوقت", detail };
};

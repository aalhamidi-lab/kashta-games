import { DESCRIBED_POINTS, type OutsiderView, type PersonView, type TabooView } from "#game/index.ts";
import { counted, POINTS, type CountedNoun } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

export const MIXING = "يتم دمج الإجابات بالذكاء الاصطناعي";

const WORDS: CountedNoun = { one: "كلمة وحدة", two: "كلمتين", few: "كلمات", many: "كلمة" };

export const nameOf = (people: PersonView[], id: string) => namesOf(people, [id])[0] ?? "";

export const caughtTitle = (view: OutsiderView, people: PersonView[]) => {
  const { outsider, isCaught, hasLeft } = view;
  const name = nameOf(people, outsider ?? "");
  if (hasLeft) return `اللي برا السالفة: ${name}`;
  return isCaught ? `كشفتوا ${name}!` : `ما كشفتوا ${name}!`;
};

interface Suspicion {
  suspect: string;
  voters: string[];
}

// what: who was suspected, and by whom, starting with whoever most of them suspected.
export const suspicions = ({ votes, order }: OutsiderView): Suspicion[] =>
  order
    .map(suspect => ({ suspect, voters: Object.keys(votes).filter(voter => votes[voter] === suspect) }))
    .filter(({ voters }) => voters.length > 0)
    .sort((one, other) => other.voters.length - one.voters.length);

// why: some may have been right and still lost the vote, and without a reason that looks like a mistake.
export const voteText = (view: OutsiderView, people: PersonView[]) => {
  const [first, second] = suspicions(view);
  if (first === undefined) return "ما أحد صوّت";
  if (!Object.values(view.votes).includes(view.outsider ?? "")) return "ما أحد شك صح";
  return first.voters.length === second?.voters.length
    ? "الأصوات تعادلت"
    : `أكثر الأصوات على ${nameOf(people, first.suspect)}`;
};

export const endText = (view: OutsiderView, people: PersonView[]) =>
  view.hasLeft
    ? ["اللي برا السالفة مو معنا الحين، وانتهت الجولة بدون نقاط", `السالفة كانت «${view.word ?? ""}»`]
    : [guessText(view), voteText(view, people)];

const guessText = ({ options, guess, word }: OutsiderView) => {
  const isRight = guess !== null && options[guess] === word;
  return `السالفة كانت «${word ?? ""}»، و${isRight ? "انعرفت" : "ما انعرفت"} في الأخير`;
};

export const gotIn = ({ said }: TabooView) => said.filter(({ result }) => result === "got").length;

export const gotText = (taboo: TabooView) => {
  const got = gotIn(taboo);
  return got === 0 ? "ما انعرفت ولا كلمة" : `انعرفت ${counted(got, WORDS)}`;
};

// what: what this turn gave whoever described, and whoever knew a word.
export const paidText = (taboo: TabooView) => {
  const got = gotIn(taboo);
  if (got === 0) return null;
  const each = counted(DESCRIBED_POINTS, POINTS);
  return `الوصف جاب ${counted(got * DESCRIBED_POINTS, POINTS)}، وكل كلمة ${each} للي عرفها`;
};

export const wonTitle = ({ gains }: { gains: Record<string, number> }, people: PersonView[]) => {
  const most = Math.max(0, ...Object.values(gains));
  if (most === 0) return "ما أحد أخذ نقاط";
  const winners = people.filter(({ id }) => gains[id] === most).map(({ name }) => name);
  return winners.length > 3 ? "تعادل بينكم!" : `كفو ${inWords(winners)}!`;
};

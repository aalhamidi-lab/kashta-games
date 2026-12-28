import type { OutsiderView, PersonView, StageView, TabooView } from "#game/index.ts";
import { counted, type CountedNoun } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

export type PartyView = OutsiderView | TabooView;

export const isPartyView = (stage: StageView | null): stage is PartyView =>
  stage?.kind === "outsider" || stage?.kind === "taboo";

const WORDS: CountedNoun = { one: "كلمة وحدة", two: "كلمتين", few: "كلمات", many: "كلمة" };

export const nameOf = (people: PersonView[], id: string) => namesOf(people, [id])[0] ?? "";

// what: whether the round ended because the one who was out of it is no longer at the table.
const hasLeft = ({ outsider, votes, guess }: OutsiderView, people: PersonView[]) =>
  guess === null && Object.keys(votes).length === 0 && people.every(({ id, isGone }) => id !== outsider || isGone);

export const caughtTitle = (view: OutsiderView, people: PersonView[]) => {
  const { outsider, isCaught } = view;
  const name = nameOf(people, outsider ?? "");
  if (hasLeft(view, people)) return `اللي برا السالفة: ${name}`;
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
  hasLeft(view, people)
    ? ["اللي برا طلع من اللعبة، وانتهت الجولة بدون نقاط", `السالفة كانت «${view.word ?? ""}»`]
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

export const tabooTitle = ({ gains }: TabooView, people: PersonView[]) => {
  const most = Math.max(0, ...Object.values(gains));
  if (most === 0) return "ما أحد أخذ نقاط";
  const winners = people.filter(({ id }) => gains[id] === most).map(({ name }) => name);
  return winners.length > 3 ? "تعادل بينكم!" : `كفو ${inWords(winners)}!`;
};

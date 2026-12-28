import type { OutsiderView, PersonView, StageView, TabooView } from "#game/index.ts";
import { counted, type CountedNoun } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

export type PartyView = OutsiderView | TabooView;

export const isPartyView = (stage: StageView | null): stage is PartyView =>
  stage?.kind === "outsider" || stage?.kind === "taboo";

const WORDS: CountedNoun = { one: "كلمة وحدة", two: "كلمتين", few: "كلمات", many: "كلمة" };

export const nameOf = (people: PersonView[], id: string) => namesOf(people, [id])[0] ?? "";

export const caughtTitle = ({ outsider, isCaught }: OutsiderView, people: PersonView[]) => {
  const name = nameOf(people, outsider ?? "");
  return isCaught ? `كشفتوا ${name}!` : `ما كشفتوا ${name}!`;
};

// why: a vote may find them and still lose to the others, and whoever was right has points for it.
export const catchersText = ({ votes, outsider }: OutsiderView, people: PersonView[]) => {
  const catchers = Object.keys(votes).filter(voter => votes[voter] === outsider);
  return catchers.length === 0 ? "ما أحد شك صح" : `اللي شكّوا صح: ${inWords(namesOf(people, catchers))}`;
};

export const guessText = ({ options, guess, word }: OutsiderView) => {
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

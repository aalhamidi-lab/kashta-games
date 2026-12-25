import type { PersonView, SameView } from "#game/index.ts";
import { arabicNumber, counted, TIMES } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

const FEW = 2;
const LONGEST_NAMES = 22;
const MOST_PAIRS_NAMED = 2;

export const alikeWords = (alike: string[], people: PersonView[]) => {
  const here = people.filter(({ isGone }) => !isGone);
  const names = namesOf(here, alike);
  if (names.length === 0) return "ولا أحد!";
  if (names.length > 1 && names.length === here.length) return "كلكم!";
  const list = inWords(names);
  if (names.length === 1) return `بس ${list}!`;
  return names.length <= FEW && list.length <= LONGEST_NAMES ? `${list}!` : `${arabicNumber(names.length)} منكم!`;
};

interface Mine {
  isMe: boolean | null;
  isPlaying: boolean;
}

export const sameStatus = (
  { isRevealed, isClosing, alike }: SameView,
  { isMe, isPlaying }: Mine,
  people: PersonView[]
) => {
  if (isRevealed || isClosing) return alikeWords(alike, people);
  if (isPlaying && isMe === null) return "تنطبق عليك؟";
  return alike.length === 0 ? "مين بعد؟" : alikeWords(alike, people);
};

// why: the names under two faces have to come in the order of the faces.
const pairOf = (people: PersonView[], pair: string[]) => people.filter(({ id }) => pair.includes(id));

// what: the end of the round: the two who had the most in common.
export const twinWords = ({ twins }: SameView, people: PersonView[]) => {
  const { times, pairs } = twins ?? { times: 0, pairs: [] };
  const named = pairs.map(pair => pairOf(people, pair).map(({ name }) => name)).filter(names => names.length === FEW);
  const [first] = named;
  if (times < FEW || first === undefined) {
    return { title: "كل واحد غير!", detail: "ما فيه اثنين تشابهوا أكثر من مرة" };
  }
  const together = `«أنا بعد!» سوا ${counted(times, TIMES)}`;
  if (named.length === 1) return { title: inWords(first), detail: `أكثر اثنين متشابهين: ${together}` };
  return named.length <= MOST_PAIRS_NAMED
    ? { title: "متشابهين!", detail: `${named.map(inWords).join("، و")}: ${together}` }
    : { title: "كلكم متشابهين!", detail: `أكثر من اثنين قالوا ${together}` };
};

export const twinsToShow = ({ twins }: SameView, people: PersonView[]) => {
  if (twins === null || twins.times < FEW || twins.pairs.length !== 1) return [];
  return pairOf(people, twins.pairs[0] ?? []);
};

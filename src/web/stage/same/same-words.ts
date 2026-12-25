import type { PersonView, SameView } from "#game/index.ts";
import { arabicNumber, counted, TIMES } from "#web/copy/arabic.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";

const FEW = 2;
const LONGEST_NAMES = 22;
const MOST_GROUPS_NAMED = 2;
const MOST_IN_TITLE = 4;
const MOST_FACES = 5;

export const alikeWords = (alike: string[], people: PersonView[], isDone: boolean) => {
  const here = people.filter(({ isGone }) => !isGone);
  const names = namesOf(here, alike);
  if (names.length === 0) return "ولا أحد!";
  if (names.length > 1 && names.length === here.length) return "كلكم!";
  const list = inWords(names);
  // why: while others can still say it, nobody is the only one yet.
  if (names.length === 1 && isDone) return `بس ${list}!`;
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
  if (isRevealed || isClosing) return alikeWords(alike, people, true);
  if (isPlaying && isMe === null) return "تنطبق عليك؟";
  return alike.length === 0 ? "مين بعد؟" : alikeWords(alike, people, false);
};

// why: the names under the faces have to come in the order of the faces.
const groupOf = (people: PersonView[], group: string[]) => people.filter(({ id }) => group.includes(id));

const oneGroup = (group: PersonView[], together: string, here: number) => {
  const names = inWords(group.map(({ name }) => name));
  if (group.length === FEW) return { title: names, detail: `أكثر اثنين متشابهين: ${together}` };
  if (group.length >= here) return { title: "كلكم متشابهين!", detail: `كل اثنين منكم قالوا ${together}` };
  const detail = `كل اثنين منهم قالوا ${together}`;
  return group.length <= MOST_IN_TITLE
    ? { title: names, detail }
    : { title: `${arabicNumber(group.length)} منكم متشابهين!`, detail: `${names}: ${detail}` };
};

// what: the end of the round: those who had the most in common.
export const twinWords = ({ twins }: SameView, people: PersonView[]) => {
  const { times, groups } = twins ?? { times: 0, groups: [] };
  const known = groups.map(group => groupOf(people, group)).filter(group => group.length >= FEW);
  const [first] = known;
  if (times < FEW || first === undefined) {
    return { title: "كل واحد غير!", detail: "ما فيه اثنين تشابهوا أكثر من مرة" };
  }
  const together = `«أنا بعد!» سوا ${counted(times, TIMES)}`;
  if (known.length === 1) return oneGroup(first, together, people.filter(({ isGone }) => !isGone).length);
  const named = known.map(group => inWords(group.map(({ name }) => name)));
  return known.length <= MOST_GROUPS_NAMED
    ? { title: "متشابهين!", detail: `${named.join("، و")}: ${together}` }
    : { title: "فيه كذا اثنين متشابهين!", detail: `كل اثنين منهم قالوا ${together}` };
};

interface Alike {
  faces: PersonView[];
  shared: string[];
}

export const NOBODY: Alike = { faces: [], shared: [] };

// what: whose faces stand over the end of the round, and what they all said.
export const twinsToShow = ({ twins }: SameView, people: PersonView[]): Alike => {
  const [group = [], ...others] = twins?.groups ?? [];
  if (twins === null || twins.times < FEW || others.length > 0) return NOBODY;
  const faces = groupOf(people, group);
  return { faces: faces.length <= MOST_FACES ? faces : [], shared: twins.shared };
};

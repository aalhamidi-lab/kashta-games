import { saysSame, sharesWord } from "#game/alike.ts";
import { shuffle } from "#game/chance.ts";
import type { Bluff, BluffAnswer } from "#game/party-types.ts";
import { BLUFF_ANSWERS } from "#game/rules.ts";
import { wordsOf } from "#game/same-text.ts";
import { asSpans, withDigits } from "#game/spoken-number.ts";
import type { Context } from "#game/types.ts";

type Lie = [person: string, text: string];
type Compared = Context["compared"];

const hasNumber = (text: string) => asSpans(withDigits(wordsOf(text))).some(word => /^\d/.test(word));

// why: a model takes «٣ أيام» and «٧ أيام» for the same thing, and numbers are what our own rules are best at.
const isSame = (one: string, other: string, compared: Compared) =>
  saysSame(one, other) ||
  (!(hasNumber(one) && hasNumber(other)) &&
    (compared ?? []).some(group => group.includes(one) && group.includes(other)));

// why: «كلب» is alike with both «الكلاب» and «كلب كبير», which are then one answer with it.
const groupsOf = (lies: Bluff["lies"], compared: Compared) =>
  Object.entries(lies).reduce<Lie[][]>((groups, lie) => {
    const isWithIt = (group: Lie[]) => group.some(([, text]) => isSame(text, lie[1], compared));
    return [...groups.filter(group => !isWithIt(group)), [...groups.filter(isWithIt).flat(), lie]];
  }, []);

const shortestOf = (group: Lie[]) =>
  group.map(([, text]) => text).reduce((one, other) => (wordsOf(other).length < wordsOf(one).length ? other : one));

// why: when several invent the same thing it stands there once, in the fewest words, and all of them are paid.
export const inventedAnswers = (lies: Bluff["lies"], { compared, newId }: Context) =>
  groupsOf(lies, compared).map((group): BluffAnswer => ({
    id: newId(),
    text: shortestOf(group),
    kind: "lie",
    authors: group.map(([person]) => person),
  }));

// why: with few people, or few who wrote, the truth would stand almost alone, so the game adds some of its own.
export const filled = (answers: BluffAnswer[], { question }: Bluff, gone: string[], context: Context) => {
  const { newId, random, compared } = context;
  const written = [...answers.flatMap(({ kind, text }) => (kind === "lie" ? text : [])), ...gone];
  const told = [...answers.map(({ text }) => text), ...gone];
  const other = shuffle(question.decoys, random).filter(decoy => !told.some(text => isSame(text, decoy, compared)));
  const isFar = (decoy: string) => !written.some(text => sharesWord(text, decoy));
  // why: «٣٠ يوم» is still better than nothing when everyone wrote of days, for then only the truth would be left.
  const free = [...other.filter(isFar), ...other.filter(decoy => !isFar(decoy))];
  const missing = Math.max(0, BLUFF_ANSWERS - answers.length);
  return [
    ...answers,
    ...free.slice(0, missing).map((text): BluffAnswer => ({ id: newId(), text, kind: "ours", authors: [] })),
  ];
};

// what: every answer that may stand there, once each, for something cleverer than our rules to compare.
export const wordsToCompare = ({ lies, question }: Bluff) => {
  const invented = groupsOf(lies, []).map(shortestOf);
  const ours = question.decoys.filter(decoy => !invented.some(text => saysSame(text, decoy)));
  return invented.length === 0 ? [] : [...invented, ...ours];
};

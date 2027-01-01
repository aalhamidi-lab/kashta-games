import { wordsOf } from "#game/same-text.ts";
import { asSpans, withDigits } from "#game/spoken-number.ts";
import { MEANS_THE_SAME } from "#game/synonyms.ts";

// why: these say how big or how old a thing is, or nothing at all, so «كلب كبير» is still «كلب».
const EMPTY = new Set(
  "زي مثل شكل كامل كامله في من على عن مع الى شي شيء فيه فيها له لها هو هي كان كانت كانوا اللي الذي التي ابو حق حقت بس جدا مره شوي نوع انواع قطعه حبه كبير كبيره كبار صغير صغيره صغار قديم قديمه جديد جديده طويل طويله قصير قصيره ضخم ضخمه عادي عاديه حلو حلوه غريب غريبه".split(
    " "
  )
);

const SHORTEST = 3;
const LONG_ENOUGH_TO_MISTYPE = 5;
const LONG_ENOUGH_TO_HEAR = 4;

const cut = (word: string, part: RegExp, shortest = SHORTEST) => {
  const rest = word.replace(part, "");
  return rest.length >= shortest ? rest : word;
};

const openOf = (word: string) =>
  cut(
    word
      .replaceAll("ء", "")
      .replaceAll("ظ", "ض")
      .replaceAll(/(.)\1{2,}/g, "$1"),
    /^(?:[وفبك]?ال|لل|ب(?=ب))/
  );

// what: a word without what people add to it or spell in their own way: «بالكلاب» and «كلابهم» are «كلاب».
const bareOf = (word: string) => {
  const alone = cut(cut(openOf(word), /ته[ما]?$/), /ه[ما]$/);
  return cut(cut(alone, /[يو]ن$/, 4), /(?:هات|ات|يه|ه|ي)$/);
};

// why: most plurals and verbs only add weak letters, as in «أرنب» and «أرانب», or «مسح» and «يمسحون».
const rootOf = (word: string) => {
  const bare = bareOf(word);
  const root = bare.replaceAll(/[اوي]/g, "");
  return root.length >= SHORTEST ? root.replace(/^ت(?=.{3})/, "") : bare;
};

// why: «ريحة» and «ريح» are bare alike, so a word that is written in a line belongs to that line first.
const SAID = new Map(MEANS_THE_SAME.flatMap((line, group) => wordsOf(line).map(word => [word, `#${group}`] as const)));
const MEANING = new Map(
  MEANS_THE_SAME.flatMap((line, group) =>
    wordsOf(line).flatMap(word => [bareOf(word), rootOf(word)].map(key => [key, `#${group}`] as const))
  )
);

interface Word {
  bare: string;
  root: string;
  // why: two words we know are only the same when they mean the same, so «حصان» is no slip for «حصاة».
  meaning: string | undefined;
}

const meant = (word: string): Word => {
  const [bare, root] = [bareOf(word), rootOf(word)];
  const meaning = SAID.get(word) ?? SAID.get(openOf(word)) ?? MEANING.get(bare) ?? MEANING.get(root);
  return { bare, root, meaning };
};

const meantIn = (text: string) => {
  const words = asSpans(withDigits(wordsOf(text)));
  const telling = words.filter(word => !EMPTY.has(word));
  return (telling.length === 0 ? words : telling).map(meant);
};

// why: one letter away from «أقلام» stand «أفلام» and «أحلام», so a word needs more letters that tell it apart.
const isLong = ({ bare, root }: Word) =>
  bare.length >= LONG_ENOUGH_TO_MISTYPE && root.length > SHORTEST && !/\d/.test(bare);

const isMistyped = (first: Word, second: Word) => {
  if (!isLong(first) || !isLong(second)) return false;
  const [a, b] = [first.bare, second.bare];
  const from = a.split("").findIndex((letter, place) => letter !== b[place]);
  const [one, other] = from === -1 ? ["", b.slice(a.length)] : [a.slice(from), b.slice(from)];
  const swapped = `${one[1] ?? ""}${one[0] ?? ""}${one.slice(2)}`;
  return [one.slice(1), one].includes(other.slice(1)) || one.slice(1) === other || swapped === other;
};

const soundOf = (word: string) =>
  word.replaceAll(/[قغج]/g, "ك").replaceAll("ص", "س").replaceAll("ط", "ت").replaceAll(/[ذض]/g, "د");

// why: «كنقر» and «كنغر» are heard the same, while short words such as «قلب» and «كلب» are not.
const isHeardTheSame = (a: string, b: string) => a.length >= LONG_ENOUGH_TO_HEAR && soundOf(a) === soundOf(b);

const isSpelledAlike = (a: Word, b: Word) =>
  a.bare === b.bare || a.root === b.root || isHeardTheSame(a.bare, b.bare) || isMistyped(a, b);

const isSameWord = (a: Word, b: Word) =>
  a.meaning === undefined || b.meaning === undefined ? isSpelledAlike(a, b) : a.meaning === b.meaning;

const areIn = (words: Word[], others: Word[]) => words.every(word => others.some(other => isSameWord(word, other)));

const isJoined = (one: Word[], other: Word[]) =>
  one.map(({ bare }) => bare).join("") === other.map(({ bare }) => bare).join("");

// why: «قطوة كبيرة» and «القطط» are one answer, and side by side they give away that both were made up.
export const saysSame = (a: string, b: string) => {
  const [one, other] = [meantIn(a), meantIn(b)];
  if (one.length === 0 || other.length === 0) return a === b;
  return isJoined(one, other) || (areIn(one, other) && areIn(other, one));
};

// why: «كلب» beside «كلب بوليسي» looks like one thought twice, but one word out of a whole sentence does not.
export const looksSame = (a: string, b: string) => {
  const [few = [], many = []] = [meantIn(a), meantIn(b)].sort((one, other) => one.length - other.length);
  return saysSame(a, b) || (few.length > 0 && few.length * 2 >= many.length && areIn(few, many));
};

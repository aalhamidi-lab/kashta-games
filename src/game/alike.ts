import { wordsOf } from "#game/same-text.ts";
import { asSpans, withDigits } from "#game/spoken-number.ts";
import { MEANS_THE_SAME } from "#game/synonyms.ts";
import { LOOKS_THE_SAME, PHRASES } from "#game/wordings.ts";

const EMPTY = new Set(
  "زي مثل كامل كامله في من على عن مع الى شي شيء فيه فيها له لها هو هي كان كانت كانوا اللي الذي التي ابو حق حقت بس جدا مره شوي نوع انواع غامق فاتح ميت ميته وحده تماما هوايي هواييه كهربايي كهرباييه رصاص ملابس اطفال بيوت مقوى طبخ يدوي يدويه منزلي منزليه".split(
    " "
  )
);

// why: «علبة صابون» and «لونه أحمر» are told apart by what follows, and not by how they begin.
const COVERS = new Set("قطعه حبه علبه كيس كرتون باكيت لون لونه لونها صور صوره شكل جثه".split(" "));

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
  return root.length >= SHORTEST ? root.replace(/^[تن](?=.{3})/, "") : bare;
};

// why: «ريحة» and «ريح» are bare alike, so a word that is written in a line belongs to that line first.
const SAID = new Map(MEANS_THE_SAME.flatMap((line, group) => wordsOf(line).map(word => [word, `#${group}`] as const)));
const LOOKS = new Map(LOOKS_THE_SAME.flatMap((line, group) => wordsOf(line).map(word => [word, `#${group}`] as const)));

const onlyOnce = (keys: (readonly [string, string])[]) => {
  const found = new Map<string, string | undefined>();
  for (const [key, meaning] of keys) found.set(key, found.has(key) && found.get(key) !== meaning ? undefined : meaning);
  return found;
};

const keyedBy = (keyOf: (word: string) => string) =>
  onlyOnce([...SAID].map(([word, meaning]) => [keyOf(word), meaning] as const));

const BARE = keyedBy(bareOf);
const ROOT = keyedBy(rootOf);

interface Word {
  bare: string;
  root: string;
  // why: two words we know are only the same when they mean the same, so «حصان» is no slip for «حصاة».
  meaning: string | undefined;
}

// why: «شاعر» does «شعر», and is not the same as it.
const isDoer = ({ bare }: Pick<Word, "bare">) => /^.ا..$/.test(bare);

const meant = (word: string): Word => {
  const [bare, root] = [bareOf(word), rootOf(word)];
  const meaning =
    SAID.get(word) ??
    SAID.get(openOf(word)) ??
    SAID.get(bare) ??
    BARE.get(bare) ??
    (isDoer({ bare }) ? undefined : ROOT.get(root));
  return { bare, root, meaning };
};

interface Meant {
  words: Word[];
  looks: Set<string>;
}

// why: «كلب كبير» is still «كلب», but «يصير كبير» is the very opposite of «يصير صغير».
const meantIn = (text: string): Meant => {
  const all = asSpans(withDigits(wordsOf(PHRASES.reduce((said, [phrase, word]) => said.replace(phrase, word), text))));
  const looks = new Set(all.slice(1).flatMap(word => LOOKS.get(openOf(word)) ?? []));
  const telling = all.filter((word, place) => !EMPTY.has(word) && !(place === 0 ? COVERS : LOOKS).has(openOf(word)));
  return telling.length === 0 ? { words: all.map(meant), looks: new Set() } : { words: telling.map(meant), looks };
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
const isHeardTheSame = (a: Word, b: Word) =>
  [
    [a.bare, b.bare],
    [a.root, b.root],
  ].some(([one = "", other = ""]) => one.length >= LONG_ENOUGH_TO_HEAR && soundOf(one) === soundOf(other));

const isSameVerb = (a: string, b: string) =>
  a.length >= SHORTEST && /^[يت]/.test(a) && /^[يت]/.test(b) && a.slice(1) === b.slice(1);

const hasSameRoot = (a: Word, b: Word) => a.root === b.root && isDoer(a) === isDoer(b);

const isSpelledAlike = (a: Word, b: Word) =>
  a.bare === b.bare || hasSameRoot(a, b) || isHeardTheSame(a, b) || isSameVerb(a.bare, b.bare) || isMistyped(a, b);

const isSameWord = (a: Word, b: Word) =>
  a.meaning === undefined || b.meaning === undefined ? isSpelledAlike(a, b) : a.meaning === b.meaning;

const areIn = (words: Word[], others: Word[]) => words.every(word => others.some(other => isSameWord(word, other)));

const isJoined = (one: Word[], other: Word[]) =>
  one.length !== other.length && one.map(({ bare }) => bare).join("") === other.map(({ bare }) => bare).join("");

const isOpposite = (one: Set<string>, other: Set<string>) =>
  one.size > 0 && other.size > 0 && ![...one].some(look => other.has(look));

// why: «قطوة كبيرة» and «القطط» are one answer, and side by side they give away that both were made up.
export const saysSame = (a: string, b: string) => {
  const [one, other] = [meantIn(a), meantIn(b)];
  if (one.words.length === 0 || other.words.length === 0) return a === b;
  if (isJoined(one.words, other.words)) return true;
  return !isOpposite(one.looks, other.looks) && areIn(one.words, other.words) && areIn(other.words, one.words);
};

// why: an answer of ours is chosen freely, so it stays away from whatever only shares a word with one of theirs.
export const sharesWord = (a: string, b: string) => {
  const [one, other] = [meantIn(a).words, meantIn(b).words];
  return one.some(word => other.some(another => isSameWord(word, another)));
};

// why: «طائرة» is spelled like «طائر» with an ending, yet both are known, and as two things.
export const isAnotherThing = (text: string, other: string) => {
  const { words } = meantIn(other);
  return meantIn(text).words.some(word => word.meaning !== undefined && !words.some(one => isSameWord(word, one)));
};

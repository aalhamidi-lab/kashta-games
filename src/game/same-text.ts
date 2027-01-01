const ARTICLE = "ال";
const LONGEST_BARE_WORD = 3;

const withoutMarks = (text: string) => text.replaceAll(/[\u064B-\u065F\u0670\u0640]/g, "");

const sameLetters = (text: string) =>
  withoutMarks(text)
    .replaceAll(/[أإآٱ]/g, "ا")
    .replaceAll("ة", "ه")
    .replaceAll("ى", "ي")
    .replaceAll("ؤ", "و")
    .replaceAll("ئ", "ي")
    .replaceAll(/[^\u0621-\u064A\d a-zA-Z٠-٩]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const WESTERN = "0123456789";
const sameDigits = (text: string) => text.replaceAll(/[٠-٩]/g, digit => WESTERN["٠١٢٣٤٥٦٧٨٩".indexOf(digit)] ?? digit);

const withoutArticle = (word: string) =>
  word.length > LONGEST_BARE_WORD && word.startsWith(ARTICLE) ? word.slice(ARTICLE.length) : word;

export const wordsOf = (text: string) => sameLetters(sameDigits(text)).map(word => word.toLowerCase());

// why: people type hamzas, the final ta and «ال» in different ways, and all of them know the word.
export const isSameAnswer = (a: string, b: string) => {
  const plain = (text: string) => sameLetters(sameDigits(text)).map(withoutArticle).join(" ").toLowerCase();
  return plain(a) !== "" && plain(a) === plain(b);
};

const ENDING = /(?:ات|ين|ون|ه)$/;
const SHORTEST_STEM = 3;

const stemOf = (word: string) => {
  const bare = withoutArticle(word).toLowerCase();
  const stem = bare.replace(ENDING, "");
  return stem.length >= SHORTEST_STEM ? stem : bare;
};

const stemsOf = (text: string) => new Set(sameLetters(sameDigits(text)).map(stemOf));

// what: every word of the one is in the other, such as «مكعب» for «مكعبات», or «خبز» for «لب خبز».
export const isWithin = (text: string, whole: string) => {
  const [stems, all] = [stemsOf(text), stemsOf(whole)];
  return stems.size > 0 && [...stems].every(stem => all.has(stem));
};

export const isSameText = (a: string, b: string) => {
  const plain = (text: string) => sameLetters(text).join(" ").toLowerCase() || text;
  return plain(a) === plain(b);
};

// what: whether a text holds what someone typed to look for it, however they spell it.
export const holdsText = (text: string, wanted: string) =>
  sameLetters(text).join(" ").toLowerCase().includes(sameLetters(wanted).join(" ").toLowerCase());

export const tidyName = (name: string) => name.trim().replaceAll(/\s+/g, " ");

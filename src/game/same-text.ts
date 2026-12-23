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

const withoutArticle = (word: string) =>
  word.length > LONGEST_BARE_WORD && word.startsWith(ARTICLE) ? word.slice(ARTICLE.length) : word;

// why: people type hamzas, the final ta and «ال» in different ways, and all of them know the word.
export const isSameAnswer = (a: string, b: string) => {
  const plain = (text: string) => sameLetters(text).map(withoutArticle).join(" ").toLowerCase();
  return plain(a) !== "" && plain(a) === plain(b);
};

export const isSameName = (a: string, b: string) => {
  const plain = (text: string) => sameLetters(text).join(" ").toLowerCase() || text;
  return plain(a) === plain(b);
};

// what: whether a text holds what someone typed to look for it, however they spell it.
export const holdsText = (text: string, wanted: string) =>
  sameLetters(text).join(" ").toLowerCase().includes(sameLetters(wanted).join(" ").toLowerCase());

export const tidyName = (name: string) => name.trim().replaceAll(/\s+/g, " ");

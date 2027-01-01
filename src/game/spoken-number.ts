const UNITS = ["واحد", "اثن", "ثلاث", "اربع", "خمس", "ست", "سبع", "ثمان", "تسع"];
const TENS = ["عشر", "عشرين", "ثلاثين", "اربعين", "خمسين", "ستين", "سبعين", "ثمانين", "تسعين"];

const NUMBERS = new Map<string, number>([
  ["ثنين", 2],
  ["اثنين", 2],
  ["ثنتين", 2],
  ["ثماني", 8],
  ["ثمانيه", 8],
  ["ميه", 100],
  ["مايه", 100],
  ["ميتين", 200],
  ["مايتين", 200],
  ["الف", 1000],
  ["الفين", 2000],
  ...UNITS.flatMap((word, place) => [[word, place + 1] as const, [`${word}ه`, place + 1] as const]),
  ...TENS.flatMap((word, place) => [[word, (place + 1) * 10] as const, [`${word}ه`, (place + 1) * 10] as const]),
  ...UNITS.flatMap((word, place) => ["ميه", "مايه"].map(hundred => [word + hundred, (place + 1) * 100] as const)),
]);

// why: «خمسطعش», «خمستعشر» and «خمسة عشر» are all said, and the start of the word tells which one it is.
const TEEN = /.[تطد]?ا?عشر?$/;
const TEEN_STARTS = [/^(?:ا?ح|ه)د/, /^ا?[ثط]ن/, /^ثل/, /^ارب/, /^خمس/, /^س[تط]/, /^سبع/, /^ثم/, /^تس/];

const teenIn = (word: string) => {
  const place = TEEN.test(word) ? TEEN_STARTS.findIndex(start => start.test(word)) : -1;
  return place === -1 ? undefined : place + 11;
};

const numberIn = (word: string) => (/^\d+$/.test(word) ? Number(word) : (NUMBERS.get(word) ?? teenIn(word)));

const PAIRS = new Map([
  ["يومين", "يوم"],
  ["ساعتين", "ساعه"],
  ["دقيقتين", "دقيقه"],
  ["ثانيتين", "ثانيه"],
  ["شهرين", "شهر"],
  ["سنتين", "سنه"],
  ["اسبوعين", "اسبوع"],
]);

// what: what a number becomes with the word after it, as in «خمس وأربعين», «ثلاث مية» and «خمسة عشر».
const joined = (sum: number, next: string) => {
  const added = next.startsWith("و") ? numberIn(next.slice(1)) : undefined;
  if (added !== undefined) return sum + added;
  const number = numberIn(next);
  if (number === 10 && sum < 10) return sum + number;
  return number !== undefined && number >= 100 && sum < number ? sum * number : undefined;
};

const twoOf = (word: string) => {
  const unit = PAIRS.get(word.replace(/ان$/, "ين"));
  return unit === undefined ? [word] : ["2", unit];
};

const isNumber = (word: string | undefined) => word !== undefined && /^\d+$/.test(word);

// what: «خمس وأربعين دقيقه» as «45 دقيقه», so that a number said and a number typed are the same.
export const withDigits = (words: string[]) => {
  const all: string[] = [];
  for (const word of words.flatMap(one => twoOf(one))) {
    const last = all.at(-1);
    const sum = isNumber(last) ? joined(Number(last), word) : undefined;
    if (sum !== undefined) all.pop();
    all.push(String(sum ?? numberIn(word) ?? word));
  }
  return all;
};

const MINUTES_IN = new Map<string, number>([
  ["دقيقه", 1],
  ["دقايق", 1],
  ["ساعه", 60],
  ["ساعات", 60],
  ["يوم", 1440],
  ["ايام", 1440],
  ["اسبوع", 10_080],
  ["اسابيع", 10_080],
  ["شهر", 43_200],
  ["شهور", 43_200],
  ["اشهر", 43_200],
  ["سنه", 525_600],
  ["سنين", 525_600],
  ["سنوات", 525_600],
]);
const PARTS = new Map([
  ["نص", 0.5],
  ["نصف", 0.5],
  ["ربع", 0.25],
  ["ثلث", 1 / 3],
]);

const DAY = 1440;
const inDays = (minutes: number) => (minutes % DAY === 0 ? [String(minutes / DAY), "يوم"] : [String(minutes), "دقيقه"]);

const partIn = (word = "") => PARTS.get(word) ?? 0;
const moreIn = (word = "") => (word.startsWith("و") ? partIn(word.slice(1)) : 0);

// why: «نص ساعة» is «٣٠ دقيقة» and «أسبوع» is «٧ أيام», and «ساعة» is never «ساعتين».
export const asSpans = (words: string[]) => {
  const all: string[] = [];
  words.forEach((word, place) => {
    const span = MINUTES_IN.get(word);
    if (moreIn(word) > 0 && MINUTES_IN.has(words[place - 1] ?? "")) return;
    if (span === undefined) {
      all.push(word);
      return;
    }
    const before = all.at(-1);
    const times = isNumber(before) ? Number(before) : partIn(before);
    if (times > 0) all.pop();
    const length = Math.round(((times || 1) + moreIn(words[place + 1])) * span);
    all.push(...inDays(length));
  });
  return all;
};

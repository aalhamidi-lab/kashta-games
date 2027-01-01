import type { Deed, Title } from "#game/index.ts";
import { arabicNumber, counted, PICTURE_NOUN, TIMES, VOTES, WORD_NOUN, type CountedNoun } from "#web/copy/arabic.ts";

interface Words {
  // what: for whoever did the most of it, and for anyone else who did it well.
  best: string;
  good: string;
  reason: (count: number) => string;
}

const ANSWERS: CountedNoun = { one: "جواب واحد صح", two: "جوابين صح", few: "أجوبة صح", many: "جواب صح" };
const JUDGEMENTS: CountedNoun = { one: "حكم واحد صح", two: "حكمين صح", few: "أحكام صح", many: "حكم صح" };
const GUESSES: CountedNoun = { one: "توقّع واحد صح", two: "توقّعين صح", few: "توقعات صح", many: "توقّع صح" };
const HITS: CountedNoun = { one: "ضربة وحدة صح", two: "ضربتين صح", few: "ضربات صح", many: "ضربة صح" };
const LETTERS: CountedNoun = { one: "حرف واحد صح", two: "حرفين صح", few: "حروف صح", many: "حرف صح" };
const COUNTRIES: CountedNoun = { one: "دولة وحدة", two: "دولتين", few: "دول", many: "دولة" };
const TALKS: CountedNoun = { one: "سالفة وحدة", two: "سالفتين", few: "سوالف", many: "سالفة" };
const PARTS: CountedNoun = { one: "مشاركة وحدة", two: "مشاركتين", few: "مشاركات", many: "مشاركة" };
const FRIENDS: CountedNoun = { one: "واحد من الربع", two: "اثنين من الربع", few: "من الربع", many: "من الربع" };

// why: a title is a thing and not a description, so that it suits whoever takes it.
const WORDS: Record<Exclude<Deed, "joined">, Words> = {
  hidden: {
    best: "سرّك في بير",
    good: "وجه ما ينقرا",
    reason: count => `برا السالفة ${counted(count, TIMES)} بدون ما ينكشف السر`,
  },
  fooled: {
    best: "أحلى مقلب",
    good: "حبكة متقونة",
    reason: count => `جواب من الراس، وصدّقه ${counted(count, FRIENDS)}`,
  },
  laugh: {
    best: "ضحكة اللمّة",
    good: "نكتة حاضرة",
    reason: count => `${counted(count, VOTES)} لأطرف تكملة`,
  },
  tale: {
    best: "سالفة محبوكة",
    good: "علوم تحيّر",
    reason: count => `سالفة احتار فيها ${counted(count, FRIENDS)}`,
  },
  sketch: {
    best: "ريشة اللمّة",
    good: "رسم يتكلم",
    reason: count => `رسم عرفه ${counted(count, FRIENDS)}`,
  },
  dial: {
    best: "بوصلة اللمّة",
    good: "على بعد خطوة",
    reason: count => `قريب من النجمة ${counted(count, TIMES)}`,
  },
  describe: {
    best: "أحلى شرح",
    good: "كلام يوصل",
    reason: count => `${counted(count, WORD_NOUN)} وصلت للربع بدون الممنوع`,
  },
  guessed: {
    best: "لقطة على الطاير",
    good: "أذن صاغية",
    reason: count => `${counted(count, WORD_NOUN)} انعرفت من الوصف`,
  },
  calm: {
    best: "أعصاب ثلج",
    good: "يد ثابتة",
    reason: count => `${counted(count, ANSWERS)} والقنبلة شغّالة`,
  },
  talk: {
    best: "زينة السوالف",
    good: "كلام موزون",
    reason: count => `${counted(count, TALKS)} بتقييم ٨ أو أكثر`,
  },
  sure: {
    best: "قلب الأسد",
    good: "ثقة في محلها",
    reason: count => `أعلى ثقة ${counted(count, TIMES)}، والجواب صح`,
  },
  mates: {
    best: "عِشرة عمر",
    good: "خبرة بالربع",
    reason: count => `${counted(count, GUESSES)} عن الربع`,
  },
  first: {
    best: "أسرع إصبع",
    good: "إصبع خفيف",
    reason: count => `أول جواب صح ${counted(count, TIMES)}`,
  },
  spotted: {
    best: "عين ما تنخدع",
    good: "نظرة خبير",
    reason: count => counted(count, JUDGEMENTS),
  },
  country: {
    best: "جواز سفر اللمّة",
    good: "خريطة متنقلة",
    reason: count => `${counted(count, COUNTRIES)} في مكانها الصح على الكرة`,
  },
  search: {
    best: "عين صقر",
    good: "نظر ستة على ستة",
    reason: count => `${counted(count, WORD_NOUN)} من بين الحروف`,
  },
  memory: {
    best: "ذاكرة ما تنسى",
    good: "عين لقّاطة",
    reason: count => `${counted(count, PICTURE_NOUN)} محفوظة صح`,
  },
  hunt: {
    best: "أدق إصبع",
    good: "إصبع ما يهاب",
    reason: count => counted(count, HITS),
  },
  dish: {
    best: "أحلى نَفَس بالطبخ",
    good: "بهار القدر",
    reason: count => `${counted(count, LETTERS)} في القدر`,
  },
  word: {
    best: "قاموس اللمّة",
    good: "كنز كلمات",
    reason: count => `${counted(count, WORD_NOUN)} انعرفت من حروفها`,
  },
  right: {
    best: "موسوعة اللمّة",
    good: "الجواب الحاضر",
    reason: count => counted(count, ANSWERS),
  },
};

// why: whoever only joined in is a taste of the gathering, and each has a taste of their own.
const TASTES = [
  "روح اللمّة",
  "ملح الجلسة",
  "نور المكان",
  "هيل الدلّة",
  "زعفران القهوة",
  "نعناع الشاهي",
  "بهار الكبسة",
  "عسل اللمّة",
  "زبدة السالفة",
  "سكّر الجلسة",
  "فستق الحلى",
  "قرفة الشتا",
  "ورد الطايف",
];

const tasteOf = (nth: number) => TASTES[nth % TASTES.length] ?? "روح اللمّة";

export const titleWords = ({ deed, isBest, nth, count }: Title) => {
  if (deed === null) return { title: tasteOf(nth), reason: "الحضور لحاله يكفي" };
  if (deed === "joined") return { title: tasteOf(nth), reason: `${counted(count, PARTS)} الليلة` };
  const { best, good, reason } = WORDS[deed];
  return { title: isBest ? best : good, reason: reason(count) };
};

export const titlesCount = (shown: number, all: number) => `${arabicNumber(shown)} من ${arabicNumber(all)}`;

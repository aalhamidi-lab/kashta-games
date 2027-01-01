import type { Deed, Title } from "#game/index.ts";
import { arabicNumber, counted, PICTURE_NOUN, TIMES, VOTES, WORD_NOUN, type CountedNoun } from "#web/copy/arabic.ts";

interface Words {
  // what: for whoever did the most of it, and for anyone else who did it well.
  best: string;
  good: string;
  reason: (count: number) => string;
}

const ANSWERS: CountedNoun = { one: "جواب واحد صح", two: "جوابين صح", few: "أجوبة صح", many: "جواب صح" };
const GUESSES: CountedNoun = { one: "توقع واحد صح", two: "توقعين صح", few: "توقعات صح", many: "توقع صح" };
const HITS: CountedNoun = { one: "ضربة وحدة صح", two: "ضربتين صح", few: "ضربات صح", many: "ضربة صح" };
const LETTERS: CountedNoun = { one: "حرف واحد صح", two: "حرفين صح", few: "حروف صح", many: "حرف صح" };
const TALKS: CountedNoun = { one: "سالفة وحدة", two: "سالفتين", few: "سوالف", many: "سالفة" };
const PARTS: CountedNoun = { one: "مشاركة وحدة", two: "مشاركتين", few: "مشاركات", many: "مشاركة" };

const onTopic = (best: string, good: string, topic: string): Words => ({
  best,
  good,
  reason: count => `${counted(count, ANSWERS)} ${topic}`,
});

// why: a title is a thing and not a description, so that it suits whoever takes it.
const WORDS: Record<Exclude<Deed, "joined">, Words> = {
  quran: onTopic("ضبط الآيات", "معرفة بالسوَر", "في أسئلة القرآن الكريم"),
  prophets: onTopic("دراية بقصص الأنبياء", "معرفة بالأنبياء", "في «من النبي؟»"),
  religion: onTopic("إلمام بالسيرة والفقه", "معلومة بمرجعها", "في أسئلة السيرة والفقه"),
  history: onTopic("ذاكرة التاريخ", "آلة الزمن", "عن التاريخ"),
  home: onTopic("خريطة بلادي", "خط السفر", "عن ربوع بلادي"),
  world: onTopic("أطلس اللمّة", "جواز مليان أختام", "في جغرافيا العالم"),
  wild: onTopic("كشتة على أصولها", "شبّة الضو", "عن البر والكشتات"),
  folk: onTopic("كنز الشعبيات", "حكمة الأولين", "في الأمثال والشعر"),
  poetry: onTopic("ديوان اللمّة", "بيت القصيد", "في «رتّب البيت»"),
  general: onTopic("بنك المعلومات", "معلومة في وقتها", "في المعلومات العامة"),
  hidden: {
    best: "سر في بير",
    good: "سر مقفول",
    reason: count => `برا السالفة ${counted(count, TIMES)} بدون ما ينكشف السر`,
  },
  fooled: {
    best: "أحلى مقلب",
    good: "حبكة مضبوطة",
    reason: count => `جواب من الراس مشى على الربع ${counted(count, TIMES)}`,
  },
  laugh: {
    best: "فاكهة الجلسة",
    good: "نكتة حاضرة",
    reason: count => `${counted(count, VOTES)} لأطرف تكملة`,
  },
  tale: {
    best: "سالفة محبوكة",
    good: "لغز اللمّة",
    reason: count => `سالفة حيّرت الربع ${counted(count, TIMES)}`,
  },
  sketch: {
    best: "لوحة فنية",
    good: "رسم يتكلم",
    reason: count => `رسم انعرف ${counted(count, TIMES)}`,
  },
  dial: {
    best: "بوصلة اللمّة",
    good: "إبرة مضبوطة",
    reason: count => `إبرة قريبة من النجمة ${counted(count, TIMES)}`,
  },
  describe: {
    best: "أحلى شرح",
    good: "كلام يوصل",
    reason: count => `${counted(count, WORD_NOUN)} بوصف ما فيه ممنوع`,
  },
  guessed: {
    best: "لقطة على الطاير",
    good: "أذن صاغية",
    reason: count => `${counted(count, WORD_NOUN)} بتخمين من الوصف`,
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
    good: "برق خاطف",
    reason: count => `أول جواب صح ${counted(count, TIMES)}`,
  },
  spotted: {
    best: "عين ما تنخدع",
    good: "نظرة خبير",
    reason: count => `${counted(count, TIMES)} ما مشت فيها الحيلة`,
  },
  search: {
    best: "عين صقر",
    good: "نظر ستة على ستة",
    reason: count => `${counted(count, WORD_NOUN)} من بين الحروف`,
  },
  memory: {
    best: "ذاكرة ما تنسى",
    good: "ألبوم صور",
    reason: count => `${counted(count, PICTURE_NOUN)} من الذاكرة`,
  },
  hunt: {
    best: "ضربة معلّم",
    good: "تصويب مضبوط",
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
    reason: count => `${counted(count, WORD_NOUN)} بتخمين صح`,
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
  "هيل الدلة",
  "زعفران القهوة",
  "نعناع الشاهي",
  "بهار الكبسة",
  "عسل اللمّة",
  "زبدة السالفة",
  "سكّر الجلسة",
  "فستق الحلا",
  "زنجبيل الشتا",
  "ورد الطائف",
  "دفا الجلسة",
  "ليمون الشاهي",
  "سمن الحنيني",
];

const tasteOf = (nth: number) => TASTES[nth % TASTES.length] ?? "روح اللمّة";

export const titleWords = ({ deed, isBest, nth, count }: Title) => {
  if (deed === null) return { title: tasteOf(nth), reason: "حضور يحلّي الجلسة" };
  if (deed === "joined") return { title: tasteOf(nth), reason: `${counted(count, PARTS)} الليلة` };
  const { best, good, reason } = WORDS[deed];
  return { title: isBest ? best : good, reason: reason(count) };
};

export const titlesCount = (shown: number, all: number) => `${arabicNumber(shown)} من ${arabicNumber(all)}`;

// what: the last word of the titles, for everyone to say.
export const BLESSING = "قولوا ما شاء الله";

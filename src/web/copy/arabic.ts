const DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const arabicNumber = (value: number) =>
  String(Math.round(value * 10) / 10)
    .replaceAll(/\d/g, digit => DIGITS.charAt(Number(digit)))
    .replace(".", "٫");

// why: this face draws the Arabic zero as a small dot, which reads as a bullet when no other digit is beside it.
export const scoreText = (points: number) => (points === 0 ? "صفر" : arabicNumber(points));

export const shareText = (share: number) => (share === 0 ? "صفر" : `${arabicNumber(share)}٪`);

export interface CountedNoun {
  one: string;
  two: string;
  few: string;
  many: string;
}

const FEW_FROM = 3;
const FEW_TO = 10;

export const counted = (count: number, { one, two, few, many }: CountedNoun) => {
  if (count === 1) return one;
  if (count === 2) return two;
  const lastTwo = count % 100;
  return `${arabicNumber(count)} ${lastTwo >= FEW_FROM && lastTwo <= FEW_TO ? few : many}`;
};

export const PLAYERS: CountedNoun = { one: "لاعب واحد", two: "لاعبين", few: "لاعبين", many: "لاعب" };
export const POINTS: CountedNoun = { one: "نقطة", two: "نقطتين", few: "نقاط", many: "نقطة" };
export const MISTAKES: CountedNoun = { one: "غلطة", two: "غلطتين", few: "غلطات", many: "غلطة" };
export const HITS: CountedNoun = { one: "جلدة وحدة", two: "جلدتين", few: "جلدات", many: "جلدة" };
export const SLIPS: CountedNoun = { one: "غلطة وحدة", two: "غلطتين", few: "غلطات", many: "غلطة" };
export const TIMES: CountedNoun = { one: "مرة وحدة", two: "مرتين", few: "مرات", many: "مرة" };
export const TURNS: CountedNoun = { one: "دور واحد", two: "دورين", few: "أدوار", many: "دور" };
export const LAPS_NOUN: CountedNoun = { one: "لفّة وحدة", two: "لفّتين", few: "لفّات", many: "لفّة" };
export const SEGMENTS: CountedNoun = { one: "فقرة وحدة", two: "فقرتين", few: "فقرات", many: "فقرة" };
export const VOTES: CountedNoun = { one: "صوت واحد", two: "صوتين", few: "أصوات", many: "صوت" };
export const REVIEWS: CountedNoun = { one: "تقييم واحد", two: "تقييمين", few: "تقييمات", many: "تقييم" };
export const EVENINGS: CountedNoun = { one: "لمّة وحدة", two: "لمّتين", few: "لمّات", many: "لمّة" };
export const HOSTS: CountedNoun = { one: "مدير واحد", two: "مديرين", few: "مدراء", many: "مدير" };
export const PICTURE_NOUN: CountedNoun = { one: "صورة وحدة", two: "صورتين", few: "صور", many: "صورة" };
export const LETTER_NOUN: CountedNoun = { one: "حرف واحد", two: "حرفين", few: "حروف", many: "حرف" };
export const WORD_NOUN: CountedNoun = { one: "كلمة وحدة", two: "كلمتين", few: "كلمات", many: "كلمة" };
export const MINUTES: CountedNoun = { one: "دقيقة", two: "دقيقتين", few: "دقايق", many: "دقيقة" };
export const SECONDS: CountedNoun = { one: "ثانية", two: "ثانيتين", few: "ثواني", many: "ثانية" };

export const OPTION_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"] as const;

import { isWithin } from "#game/same-text.ts";

const NUMBER_WORDS = [
  ..."صفر عشرة عشرين ثلاثين أربعين خمسين ستين سبعين ثمانين تسعين مية ميه مئة مائة نص نصف بالمية بالميه بالمئة اثنعش اطنعش".split(
    " "
  ),
];

// why: from eleven on people write them as they say them, such as «خمسطعش», «خمستعش» and «خمسطعشر».
const TEENS = /[تطد]عشر?(?![\u0621-\u064A])/;
const MARKS = /[\u064B-\u065F\u0640]/g;

// why: «تسعين» tells as much as «٩٠».
export const hasNumberWord = (text: string) =>
  TEENS.test(text.replaceAll(MARKS, "")) || NUMBER_WORDS.some(word => isWithin(word, text));

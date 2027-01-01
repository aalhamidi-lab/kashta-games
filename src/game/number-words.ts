import { isWithin } from "#game/same-text.ts";

const NUMBER_WORDS = [
  ..."صفر عشرة عشرين ثلاثين أربعين خمسين ستين سبعين ثمانين تسعين مية ميه مئة مائة نص نصف بالمية بالميه بالمئة عشر".split(
    " "
  ),
];

// why: from eleven on people write them as they say them, such as «خمسطعش», «اثنعشر» and «خمستاشر».
const TEENS = /(?:[تطد]عشر?|[ثط]نا?عشر?|[نثسع]عشر|[تطد]اشر|[تط]اعشر?)(?![\u0621-\u064A])/;
const MARKS = /[\u064B-\u065F\u0640]/g;
// why: «انتعش» and «يرتعش» end like a number and are none.
const REVIVED = /(?<before>^|[^\u0621-\u064A])[والبفسك]{0,3}[أاينتم]?[نر]تعش(?![\u0621-\u064A])/g;

// why: «تسعين» tells as much as «٩٠».
export const hasNumberWord = (text: string) =>
  TEENS.test(text.replaceAll(MARKS, "").replaceAll(REVIVED, " ")) || NUMBER_WORDS.some(word => isWithin(word, text));

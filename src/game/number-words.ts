import { isWithin } from "#game/same-text.ts";

const NUMBER_WORDS = [
  ..."صفر عشرة عشرين ثلاثين أربعين خمسين ستين سبعين ثمانين تسعين مية ميه مئة مائة نص نصف بالمية بالميه بالمئة احدعش اثنعش ثلطعش اربعطعش خمسطعش ستطعش سبعطعش ثمنطعش تسعطعش".split(
    " "
  ),
];

// why: «تسعين» tells as much as «٩٠».
export const hasNumberWord = (text: string) => NUMBER_WORDS.some(word => isWithin(word, text));

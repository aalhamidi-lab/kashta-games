import { isCode, tidyCode } from "#protocol/codes.ts";

export const CODE_RULE = "الرمز من ٤ إلى ٨ خانات، حروف إنجليزية وأرقام";

export const KEY_RULE = "الرقم السري ٤ أرقام";

const ARABIC_LETTER = /[ء-ي]/;

// what: what is wrong with a code that somebody typed, or null when it can be one.
export const codeProblem = (text: string) => {
  if (ARABIC_LETTER.test(text)) return "اكتبه بالإنجليزي، مثل AHLY1";
  return isCode(tidyCode(text)) ? null : CODE_RULE;
};

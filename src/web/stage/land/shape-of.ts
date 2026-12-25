import { arabicNumber, counted, LETTER_NOUN, WORD_NOUN } from "#web/copy/arabic.ts";

// why: a place of two words would read as one without being told, so its shape goes beside the hint.
export const shapeOf = (lengths: number[]) => {
  const [only] = lengths;
  if (lengths.length === 1 && only !== undefined) return counted(only, LETTER_NOUN);
  return `${counted(lengths.length, WORD_NOUN)}، حروفها ${lengths.map(arabicNumber).join(" و")}`;
};

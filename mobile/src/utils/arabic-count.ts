import { arabicNumber } from "@/utils/arabic-number";

export interface CountedNoun {
  one: string;
  two: string;
  few: string;
  many: string;
}

export const arabicCount = (count: number, { one, two, few, many }: CountedNoun) => {
  if (count === 1) return one;
  if (count === 2) return two;

  const lastTwoDigits = count % 100;
  const isFew = lastTwoDigits >= 3 && lastTwoDigits <= 10;
  return `${arabicNumber(count)} ${isFew ? few : many}`;
};

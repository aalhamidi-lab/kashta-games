const DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const arabicNumber = (value: number) =>
  String(value)
    .replace(/\d/g, digit => DIGITS.charAt(Number(digit)))
    .replace(".", "٫");

import { expect, test } from "bun:test";

import { arabicCount } from "@/utils/arabic-count";

const QUESTION = { one: "سؤال واحد", two: "سؤالين", few: "أسئلة", many: "سؤال" };

test.each([
  [1, "سؤال واحد"],
  [2, "سؤالين"],
  [3, "٣ أسئلة"],
  [10, "١٠ أسئلة"],
  [11, "١١ سؤال"],
  [20, "٢٠ سؤال"],
  [103, "١٠٣ أسئلة"],
])("%i is said the way people say it", (count, said) => {
  expect(arabicCount(count, QUESTION)).toBe(said);
});

import { describe, expect, test } from "bun:test";

import { splitMushaf } from "@/utils/split-mushaf";

const mushafRunsOf = (text: string, isVerse?: boolean) =>
  splitMushaf(text, isVerse)
    .filter(run => run.isMushaf)
    .map(run => run.text);

describe("which words are drawn in the mushaf font", () => {
  test("plain words stay in the body font", () => {
    expect(mushafRunsOf("ما عاصمة عمان؟")).toEqual([]);
  });

  test("only the verse between its quote marks changes font, and the marks do not", () => {
    expect(mushafRunsOf("أكمل: ﴿قُلۡ هُوَ﴾ من سورة")).toEqual(["قُلۡ هُوَ"]);
  });

  test("splitting loses no letter of the sentence", () => {
    const sentence = "﴿قُلۡ هُوَ﴾ ثم ﴿ٱللَّهُ أَحَدٌ﴾.";

    expect(
      splitMushaf(sentence)
        .map(run => run.text)
        .join("")
    ).toBe(sentence);
  });

  test("unquoted words with the mushaf's own marks are a verse", () => {
    expect(mushafRunsOf("ٱللَّهُ أَحَدٌ")).toEqual(["ٱللَّهُ أَحَدٌ"]);
  });

  test("a verse with no special mark is still a verse when the question says so", () => {
    expect(mushafRunsOf("لم يلد", true)).toEqual(["لم يلد"]);
  });
});

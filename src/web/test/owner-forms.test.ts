import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { DECKS } from "#content/edits.ts";
import { formOf } from "#web/owner/decks.ts";
import { editsFrom } from "#web/owner/edits-from.ts";
import { faultIn } from "#web/owner/fault-in.ts";
import { twinIn } from "#web/owner/twin-in.ts";

describe("the owner's forms", () => {
  it.each(DECKS)("reads every item of %s back exactly as it was", deck => {
    const rows = formOf(deck).rows(bundledBank);
    const items = rows.map(({ id, draft }) => editsFrom(deck, draft, id)?.[0]?.item);
    expect(items).toEqual(bundledBank[deck]);
  });

  it("turns a pasted list into one item for each line", () => {
    const edits = editsFrom("topics", { text: " أول \n\nثاني\n" }, null) ?? [];
    expect(edits.map(({ item }) => item)).toMatchObject([{ text: "أول" }, { text: "ثاني" }]);
    expect(new Set(edits.map(({ item }) => item.id)).size).toBe(2);
  });

  it("keeps a line break inside an item that is being changed", () => {
    expect(editsFrom("wisdom", { text: "سطر\nوسطر" }, "w-aaaa")).toHaveLength(1);
  });

  it("refuses a repeated option and an empty form", () => {
    const draft = formOf("questions").rows(bundledBank)[0]?.draft ?? {};
    expect(editsFrom("questions", { ...draft, wrong1: draft.answer ?? "" }, null)).toBeNull();
    expect(editsFrom("polls", { text: "موقف", option1: "خيار واحد" }, null)).toBeNull();
    expect(editsFrom("topics", { text: " \n " }, null)).toBeNull();
  });

  it("reads the words of the balloons from lines or commas, and refuses too few, too long or repeated", () => {
    const draft = { topic: "فواكه", right: "تفاح\nموز\n\nتين\nعنب", wrong: "جزر، خس، ثوم, بصل" };
    expect(editsFrom("balloons", { ...draft, level: "3" }, "b-aaaa")?.[0]?.item).toEqual({
      id: "b-aaaa",
      level: 3,
      topic: "فواكه",
      right: ["تفاح", "موز", "تين", "عنب"],
      wrong: ["جزر", "خس", "ثوم", "بصل"],
    });
    expect(editsFrom("balloons", { ...draft, right: "تفاح\nموز\nتين" }, null)).toBeNull();
    expect(editsFrom("balloons", { ...draft, right: `${draft.right}\n${"طويلة".repeat(4)}` }, null)).toBeNull();
    expect(editsFrom("balloons", { ...draft, wrong: "جزر، خس، ثوم، تفاح" }, null)).toBeNull();
  });

  it("says which word cannot be hidden among the letters, and which stands there twice", () => {
    const draft = { topic: "ألعاب", words: "بلوت، كيرم، شطرنج، دومينو، ضومنة، سبيت، هند" };
    expect(editsFrom("searches", draft, null)).not.toBeNull();
    expect(faultIn("searches", { ...draft, words: `${draft.words}، طق طاقية` })).toBe(
      "«طق طاقية»: كل كلمة من ٣ إلى ٧ حروف، بدون مسافات ولا تشكيل"
    );
    expect(faultIn("searches", { ...draft, words: `${draft.words}، بلوت` })).toBe("«بلوت» مكررة، خلّها مرة وحدة");
  });

  it.each([
    ["an empty box", { topic: " " }, "خانة «الموضوع» فاضية"],
    ["too few words", { right: "تفاح، موز، تين" }, "«الكلمات اللي تناسبه» أقل من ٤ كلمات"],
    [
      "a word that is too long",
      { wrong: "جزر، خس، ثوم، عصير الفيمتو البارد" },
      "«عصير الفيمتو البارد» طويلة، وأكثرها ١٨ حرف",
    ],
    ["a word on both sides", { wrong: "جزر، خس، ثوم، تفاح" }, "«تفاح» مكررة، خلّها مرة وحدة"],
    ["too many words", { right: Array.from({ length: 41 }, (_, no) => `ك${no}`).join("،") }, "أكثر من ٤٠ كلمة"],
  ])("names %s in a topic of balloons", (_, change, words) => {
    const draft = { topic: "فواكه", right: "تفاح، موز، تين، عنب", wrong: "جزر، خس، ثوم، بصل" };
    expect(faultIn("balloons", { ...draft, ...change })).toContain(words);
  });

  it("names the option that is there twice, and the line of a list that is too long", () => {
    const draft = formOf("questions").rows(bundledBank)[0]?.draft ?? {};
    const { answer = "" } = draft;
    expect(faultIn("questions", { ...draft, wrong2: ` ${answer} ` })).toBe(`«${answer}» مكررة، خلّها مرة وحدة`);
    expect(faultIn("polls", { text: "موقف", option1: "نعم" })).toBe("خانة «خيار ٢» فاضية");
    expect(faultIn("topics", { text: `قصير\n${"طويل ".repeat(90)}` })).toContain("وأكثرها ٤٠٠ حرف");
    const half = "كلمة ".repeat(31);
    expect(faultIn("lines", { first: half, second: half })).toContain("البيت طويل");
  });

  it("notices what is there already, however it is spelled, and also twice in one list", () => {
    const twinOf = (...form: Parameters<typeof editsFrom>) => twinIn(form[0], bundledBank, editsFrom(...form) ?? []);
    expect(twinOf("places", { text: "وين المغرب", country: "DZ" }, null)).toBe("وين المغرب");
    expect(twinOf("topics", { text: "موضوع جديد تمامًا\nموضوع جديد تماما" }, null)).toBe("موضوع جديد تمامًا");
    expect(twinOf("topics", { text: "موضوع جديد تمامًا\nوموضوع غيره" }, null)).toBeNull();
    const { id = "", draft = {} } = formOf("places").rows(bundledBank)[0] ?? {};
    expect(twinOf("places", { ...draft, level: "3" }, id)).toBeNull();
  });

  it("refuses a line of poetry with more words than a player could put back in order", () => {
    const half = "كلمة ".repeat(31);
    expect(editsFrom("lines", { first: half, second: half }, null)).toBeNull();
    expect(editsFrom("lines", { first: half, second: "كلمة" }, null)).toHaveLength(1);
  });
});

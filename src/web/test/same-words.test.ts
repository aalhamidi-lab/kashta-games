import { describe, expect, it } from "vitest";

import type { PersonView, SameView } from "#game/index.ts";
import { alikeWords, twinsToShow, twinWords } from "#web/stage/same/same-words.ts";

const person = (name: string): PersonView => ({
  id: name,
  name,
  face: 0,
  points: 0,
  hasPhone: true,
  isHere: true,
  isHost: false,
  held: 0,
  isGone: false,
});
const people = ["خالد", "نورة", "سعد", "منيرة"].map(person);

const over = (times: number, ...groups: string[][]): SameView => ({
  kind: "same",
  id: "s",
  text: "",
  mine: null,
  alike: [],
  twins: { times, groups, shared: ["ما أنام بدون مكيف"] },
  opensAt: 0,
  endsAt: 0,
  isClosing: false,
  isRevealed: true,
  nextAt: null,
  awards: [],
  done: [],
  waiting: [],
});

describe("the words of «أنا بعد!»", () => {
  it("say who is alike, by name while they are few", () => {
    expect(alikeWords(["سعد"], people, false), "others can still say it").toBe("سعد!");
    expect(alikeWords([], people, true)).toBe("ولا أحد!");
    expect(alikeWords(["سعد"], people, true)).toBe("بس سعد!");
    expect(alikeWords(["سعد", "نورة"], people, true)).toBe("سعد ونورة!");
    expect(alikeWords(["سعد", "نورة", "خالد"], people, true)).toBe("٣ منكم!");
    expect(alikeWords(["سعد", "نورة", "خالد", "منيرة"], people, true)).toBe("كلكم!");
  });

  it("name the two most alike, and say so when there are several or none", () => {
    const pair = ["خالد", "سعد"];
    expect(twinWords(over(5, pair), people)).toEqual({
      title: "خالد وسعد",
      detail: "أكثر اثنين متشابهين: «أنا بعد!» سوا ٥ مرات",
    });
    expect(twinWords(over(5, ["سعد", "خالد"]), people).title).toBe("خالد وسعد");
    expect(twinsToShow(over(5, ["سعد", "خالد"]), people).faces.map(({ name }) => name)).toEqual(pair);
    expect(twinWords(over(2, pair, ["نورة", "منيرة"]), people).detail).toContain("خالد وسعد، ونورة ومنيرة");
    expect(twinWords(over(3, pair, ["نورة", "منيرة"], ["خالد", "نورة"]), people).title).toBe("فيه كذا اثنين متشابهين!");
    expect(twinWords(over(1, pair), people).title).toBe("كل واحد غير!");
    expect(twinsToShow(over(1, pair), people)).toEqual({ faces: [], shared: [] });
  });

  it("name a group, and say «كلكم» only of everyone", () => {
    const trio = ["خالد", "نورة", "سعد"];
    expect(twinWords(over(5, trio), people)).toEqual({
      title: "خالد ونورة وسعد",
      detail: "كل اثنين منهم قالوا «أنا بعد!» سوا ٥ مرات",
    });
    expect(twinsToShow(over(5, trio), people).faces).toHaveLength(3);
    expect(twinWords(over(5, [...trio, "منيرة"]), people).title).toBe("كلكم متشابهين!");
    const six = ["أ", "ب", "ج", "د", "هـ", "و"];
    const crowd = [...people, ...six.map(person)];
    expect(twinWords(over(2, six), crowd).title).toBe("٦ منكم متشابهين!");
    expect(twinWords(over(2, six), crowd).detail).toContain("أ وب وج");
    expect(twinsToShow(over(2, six), crowd).faces).toEqual([]);
  });
});

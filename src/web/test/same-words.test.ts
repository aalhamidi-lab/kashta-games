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
  isGone: false,
});
const people = ["خالد", "نورة", "سعد", "منيرة"].map(person);

const over = (times: number, ...pairs: string[][]): SameView => ({
  kind: "same",
  id: "s",
  text: "",
  mine: null,
  alike: [],
  twins: { times, pairs },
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
    expect(alikeWords([], people)).toBe("ولا أحد!");
    expect(alikeWords(["سعد"], people)).toBe("بس سعد!");
    expect(alikeWords(["سعد", "نورة"], people)).toBe("سعد ونورة!");
    expect(alikeWords(["سعد", "نورة", "خالد"], people)).toBe("٣ منكم!");
    expect(alikeWords(["سعد", "نورة", "خالد", "منيرة"], people)).toBe("كلكم!");
  });

  it("name the two most alike, and say so when there are several or none", () => {
    const pair = ["خالد", "سعد"];
    expect(twinWords(over(5, pair), people)).toEqual({
      title: "خالد وسعد",
      detail: "أكثر اثنين متشابهين: «أنا بعد!» سوا ٥ مرات",
    });
    expect(twinWords(over(5, ["سعد", "خالد"]), people).title).toBe("خالد وسعد");
    expect(twinsToShow(over(5, ["سعد", "خالد"]), people).map(({ name }) => name)).toEqual(pair);
    expect(twinWords(over(2, pair, ["نورة", "منيرة"]), people).detail).toContain("خالد وسعد، ونورة ومنيرة");
    expect(twinWords(over(3, pair, ["نورة", "منيرة"], ["خالد", "نورة"]), people).title).toBe("كلكم متشابهين!");
    expect(twinWords(over(1, pair), people).title).toBe("كل واحد غير!");
    expect(twinsToShow(over(1, pair), people)).toEqual([]);
  });
});

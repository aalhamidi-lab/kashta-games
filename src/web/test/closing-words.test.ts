import { describe, expect, it } from "vitest";

import type { ClosingView, PersonView } from "#game/index.ts";
import { tableMarkWords, winnerWords } from "#web/copy/closing.ts";
import { maybeLeast, stepAfter, stepsOf } from "#web/stage/closing/review-steps.ts";

const person = (name: string, points: number, change: Partial<PersonView> = {}): PersonView => ({
  id: name,
  name,
  face: 1,
  points,
  isHere: true,
  hasPhone: true,
  isHost: false,
  held: 0,
  isGone: false,
  ...change,
});

const closing = (change: Partial<ClosingView> = {}): ClosingView => ({
  kind: "closing",
  id: "e1",
  calledAt: 0,
  isRevealed: false,
  boxes: [null, null, null],
  box: null,
  openedAt: null,
  canOpen: false,
  played: ["quiz", "balloons"],
  canRate: true,
  mine: null,
  count: 0,
  rated: [],
  waiting: ["أ", "ب", "ج"],
  average: null,
  favourites: [],
  ...change,
});

describe("the words of the closing", () => {
  it("names one winner with the points", () => {
    expect(winnerWords([person("سعد", 10), person("نورة", 32)])).toMatchObject({ title: "نورة", detail: "٣٢ نقطة" });
  });

  it("shares the first place between everyone who has the most points", () => {
    const words = winnerWords([person("سعد", 20), person("نورة", 20), person("فهد", 5)]);
    expect(words).toMatchObject({ title: "سعد ونورة", detail: "لكل واحد ٢٠ نقطة" });
    expect(words.winners).toHaveLength(2);
  });

  it("says that it is a draw when the names are too long to stand as a title", () => {
    const { title, detail } = winnerWords([person("أبو عبدالرحمن", 20), person("أم عبداللطيف", 20)]);
    expect(title).toBe("تعادل!");
    expect(detail).toContain("أبو عبدالرحمن وأم عبداللطيف");
  });

  it("gives an evening without points to everyone, and a winner who left keeps nothing", () => {
    expect(winnerWords([person("سعد", 0), person("نورة", 0)]).winners).toEqual([]);
    expect(winnerWords([person("سعد", 10), person("نورة", 90, { isGone: true })]).title).toBe("سعد");
  });

  it("tells how many have rated, and then what it came to", () => {
    expect(tableMarkWords(closing(), false).title).toBe("ننتظر تقييمكم");
    expect(tableMarkWords(closing({ rated: ["أ"], waiting: ["ب", "ج"] }), false).title).toBe("قيّم ١ من ٣");
    const out = tableMarkWords(closing({ average: 8.7, favourites: ["balloons"] }), false);
    expect(out).toEqual({ mark: "٨٫٧", title: "عطيتوها ٨٫٧ من ١٠", note: "وأحلى فقرة عندكم: «افقع البالون»" });
  });

  it("asks only what there is to answer", () => {
    expect(stepsOf(closing(), false)).toEqual(["score", "best", "remark", "done"]);
    expect(stepsOf(closing({ played: ["quiz"] }), true)).toEqual(["score", "trouble", "remark", "done"]);
    const three = stepsOf(closing({ played: ["quiz", "balloons", "word"] }), true);
    expect(three).toEqual(["score", "best", "least", "trouble", "remark", "done"]);
    expect(stepsOf(closing({ played: ["quiz", "verse", "word"] }), false)).not.toContain("least");
    expect(maybeLeast(["quiz", "verse", "word", "line"], "word")).toEqual(["quiz", "line"]);
    expect(stepAfter(stepsOf(closing(), false), "best")).toBe("remark");
    expect(stepAfter(stepsOf(closing(), false), "done")).toBe("done");
  });
});

import type { Page } from "@playwright/test";

import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";

import { choose, press } from "../../tests/phones/game.ts";

export const TALKS: ReadonlySet<Segment> = new Set(["hello", "talk", "story", "wisdom", "kind"]);

const rateNine = async (page: Page) => {
  const nine = page.getByRole("group", { name: "التقييم" }).getByRole("button").nth(8);
  await nine.click({ timeout: 4000 }).catch(() => undefined);
};

const talkOnce = async (host: Page, players: Page[]) => {
  await choose(host, SEGMENT_NAME.talk);
  await press(host, /اسحب/);
  await press(host, /^ابدأ/);
  await press(host, "انتهى الكلام");
  await Promise.all([host, ...players].map(rateNine));
  await host.waitForTimeout(1500);
};

// what: takes the table to a segment and starts it, after whatever it needs to have something to show.
export const start = async (host: Page, players: Page[], segment: Segment) => {
  if (segment === "titles") await talkOnce(host, players);
  if (segment === "closing") {
    await press(host, "الإدارة");
    const sheet = host.getByRole("dialog");
    await sheet.getByRole("listitem").filter({ hasText: "نورة" }).getByRole("button", { name: "+١٠" }).click();
    await sheet.getByRole("button", { name: "إغلاق" }).click();
  }
  await choose(host, SEGMENT_NAME[segment].replaceAll(/[؟!]/g, "."));
  if (segment === "closing") return;
  // why: one talk leaves the lap unfinished, and the host is asked about that.
  if (segment === "titles") await host.getByRole("dialog").getByRole("button", { name: "وقّفها" }).click();
  const opening = segment === "titles" ? /^وزّع/ : /ابدأ/;
  await press(host, TALKS.has(segment) ? /اسحب/ : opening);
};

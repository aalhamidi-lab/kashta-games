import { expect, type Page } from "@playwright/test";

import { addPeople, choose, openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

const judge = (page: Page, isTrue: boolean) =>
  page
    .getByRole("group", { name: "وش حكمك؟" })
    .getByRole("button", { name: isTrue ? "صدق" : "هياط" })
    .click();

const choice = (page: Page) => page.getByRole("group", { name: "وش بتكون السالفة؟" });

// why: every phone hears of the turn in its own time, and the slowest one may be the one that tells.
const tellerIn = async (pages: Page[]): Promise<Page> => {
  const isAsked = async () => Promise.all(pages.map(async page => choice(page).isVisible()));
  await expect.poll(async () => (await isAsked()).some(Boolean), "nobody was asked to tell").toBe(true);
  const asked = await isAsked();
  return pages.find((_, place) => asked[place]) ?? tellerIn(pages);
};

test("one tells a tale in secret true or not, the others judge it, and then it is stamped", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const all = [host, ...players];
  await choose(host, "صدق ولا هياط؟");
  await press(host, "ابدأ الجولة");
  await expect(host.getByRole("heading", { level: 2 })).toBeVisible();
  const teller = await tellerIn(all);
  const [first = host, second = host] = all.filter(page => page !== teller);
  await expect(first.getByText("الاختيار بالسر: صدق ولا هياط")).toBeVisible();
  await choice(teller).getByRole("button", { name: /هياط/ }).click();
  await expect(teller.getByText("اختيارك: هياط، وهذا سر")).toBeVisible();
  await expect(first.getByText(/اخترت/)).toHaveCount(0);
  await teller.waitForTimeout(500);
  await teller.getByRole("button", { name: "خلصت" }).click();

  await judge(first, false);
  await expect(first.getByText("وصل حكمك! ننتظر الباقين")).toBeVisible();
  await judge(second, true);
  await expect(first.getByRole("status").filter({ hasText: "هياط!" })).toBeVisible();
  await expect(first.getByText("حكمك صح!")).toBeVisible();
  await expect(second.getByText("مشت عليك!")).toBeVisible();
  await expect(teller.getByText("مشت على واحد!")).toBeVisible();
  await host.waitForTimeout(500);
  await press(host, "السالفة الجاية");
  await expect(first.getByRole("status").filter({ hasText: "هياط!" })).toHaveCount(0);
});

test("one phone hides what was chosen on it, and goes around to judge", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "فهد"]);
  await choose(page, "صدق ولا هياط؟");
  await press(page, "ابدأ الجولة");
  await page.getByRole("button", { name: /^أنا / }).click();
  await page.waitForTimeout(500);
  await choice(page).getByRole("button", { name: /صدق/ }).click();
  await expect(page.getByRole("button", { name: "خلصت" })).toBeVisible();
  await expect(page.getByText(/اخترت/)).toHaveCount(0);
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "خلصت" }).click();
  const judgeAll = async (left: number): Promise<void> => {
    if (left === 0) return;
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: /^أنا / }).click();
    await page.waitForTimeout(500);
    await judge(page, true);
    await judgeAll(left - 1);
  };
  await judgeAll(2);
  await expect(page.getByRole("status").filter({ hasText: "صدق!" })).toBeVisible();
});

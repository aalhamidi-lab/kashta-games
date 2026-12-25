import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, newPhone, openGame, optionsOf, press, questionOn } from "./game.ts";
import { brokenWords, roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "تعرّف على ربعك";

const statusOn = (page: Page) => page.getByRole("main").getByRole("status").first();

test("one answers in secret, the others guess, and everyone sees who guessed what", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const phones = [host, ...players];
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, SEGMENT);
  await press(host, "ابدأ ٣ أسئلة");
  await Promise.all(phones.map(async page => expect(optionsOf(page).first()).toBeEnabled()));
  expect(bank.tastes.map(({ text }) => text)).toContain(await questionOn(host));

  const isAsked = await Promise.all(phones.map(async page => page.getByText("وش اختيارك؟").isVisible()));
  expect(isAsked.filter(Boolean)).toHaveLength(1);
  const asked = phones[isAsked.indexOf(true)] ?? host;
  const [right = host, wrong = host] = phones.filter(page => page !== asked);
  await optionsOf(asked).nth(1).click();
  await optionsOf(right).nth(1).click();
  await expect(statusOn(right)).toHaveText("وصل توقعك، ننتظر الباقين");
  await optionsOf(wrong).first().click();

  await expect(asked.getByText("عرفوك!")).toBeVisible();
  await expect(right.getByText("كفو عليك!")).toBeVisible();
  await expect(wrong.getByText("ما صابت")).toBeVisible();
  const shown = screen.getByRole("list", { name: "الخيارات" }).getByRole("listitem");
  await expect(shown.first()).toContainText("توقعها");
  await expect(shown.nth(1)).toContainText("توقعها");
  await expect(screen.getByText("اللي توقعها صح")).toBeVisible();
});

test("one phone hears the guesses, then the answer, and then who guessed it", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["جدتي", "خالد", "منيرة"]);
  await choose(page, SEGMENT);
  await press(page, "ابدأ ٣ أسئلة");
  await expect(page.getByText("اللي بدون جوال يقول توقعه بصوته")).toBeHidden();
  await expect(statusOn(page)).toContainText("كل واحد يقول توقعه، وبعدها اضغط جواب");
  const [about = ""] = /(?<=اضغط جواب ).+/.exec(await statusOn(page).innerText()) ?? [];
  await optionsOf(page).nth(1).click();

  const card = page.getByRole("status").filter({ hasText: "مين توقعها صح؟" });
  await expect(card).toBeVisible();
  await expect(card.getByRole("button", { name: about })).toBeHidden();
  const winner = ["جدتي", "خالد", "منيرة"].find(name => name !== about) ?? "";
  await card.getByRole("button", { name: winner }).click();
  await page.getByRole("button", { name: "النقاط" }).click();
  const row = page.getByRole("dialog").getByRole("listitem").filter({ hasText: winner });
  await expect(row).toContainText("١٠");
});

for (const [width, height] of [
  [320, 568],
  [375, 553],
  [568, 320],
] as const) {
  test(`all there is to press stands above the bar on a screen of ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/solo");
    await addPeople(page, ["أبو عبدالرحمن بن عبدالعزيز", "عبدالمحسن"]);
    await choose(page, SEGMENT);
    await press(page, "ابدأ سؤالين");
    await expect(optionsOf(page).first()).toBeEnabled();
    expect(await roomAboveBar(page, optionsOf(page).last())).toBeGreaterThanOrEqual(0);
    expect(await brokenWords(page.getByRole("main"))).toEqual([]);
  });
}

import { expect, type Page } from "@playwright/test";

import { addGuests, addPeople, choose, dock, openGame, press, pressAndConfirm } from "./game.ts";
import { test } from "./phone-test.ts";

const talkOn = async (page: Page, mark: string) => {
  await press(page, /^ابدأ/);
  await press(page, "انتهى الكلام");
  await page.getByRole("group", { name: "التقييم" }).getByRole("button", { name: mark, exact: true }).click();
  await expect(page.getByText("متوسط تقييم")).toBeVisible();
};

const rateIfAsked = async (page: Page) => {
  const mark = page.getByRole("group", { name: "التقييم" }).getByRole("button", { name: "٨", exact: true });
  if (await mark.isVisible()) await mark.click({ timeout: 1000 }).catch(() => undefined);
};

const cut = (page: Page) => page.getByRole("dialog", { name: "اللفّة ما كملت" });

test("a lap that is cut keeps its points for later, says so to everyone, and goes on with the rest", async ({
  browser,
}) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await addGuests(host, ["فهد", "هيا"]);
  await choose(host, "اسحب وسولف");
  await press(host, "اسحب");
  await press(host, /^ابدأ/);
  await press(host, "انتهى الكلام");
  // why: whoever speaks has no marks to give, and the others get theirs a moment after each other.
  await expect(async () => {
    await Promise.all([host, noura].map(rateIfAsked));
    await expect(host.getByText("متوسط تقييم")).toBeVisible({ timeout: 700 });
  }).toPass();

  await choose(host, "المسابقة");
  await expect(cut(host).getByText("«اسحب وسولف»: باقي ٣ ما أخذوا دورهم")).toBeVisible();
  await expect(cut(host).getByText("جواله مفتوح").first(), "whoever has the game open is here").toBeVisible();
  await cut(host).getByRole("button", { name: "وقّفها" }).click();
  await expect(host.getByRole("heading", { name: "المسابقة" })).toBeVisible();
  await expect(noura.getByText(/نقاط «اسحب وسولف» محفوظة لين تكمّلون اللفّة/)).toBeVisible();
  await expect(noura.getByText("+٨")).toBeVisible();

  await press(host, "الفقرات");
  await host
    .getByRole("dialog")
    .getByRole("button", { name: /كمّلوا «اسحب وسولف»/ })
    .click();
  await expect(noura.getByText(/جاك الدور يا|الدور على/)).toBeVisible();
});

test("the host is told before the crowning, and may say who is not here", async ({ page }) => {
  await page.goto("/solo");
  await page.setViewportSize({ width: 320, height: 568 });
  await addPeople(page, ["سعد", "نورة", "فهد"]);
  await choose(page, "اسحب وسولف");
  await press(page, "اسحب");
  await talkOn(page, "٨");
  await choose(page, "التتويج");
  const sheet = page.getByRole("dialog", { name: "قبل التتويج" });
  await expect(sheet.getByText("«اسحب وسولف»: باقي اثنين ما أخذوا دورهم")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "كمّلوها" })).toBeInViewport({ ratio: 1 });
  await sheet.getByRole("button", { name: "كمّلوها" }).click();
  await press(page, "اللي بعده");
  await talkOn(page, "٦");

  await choose(page, "التتويج");
  await expect(sheet.getByText("«اسحب وسولف»: باقي واحد ما أخذ دوره")).toBeVisible();
  await pressAndConfirm(sheet.getByRole("button", { name: "مو موجود" }));
  await expect(page.getByText("ما بقى أحد ما أخذ دوره، وثبتت النقاط للكل.")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "تمام" }).click();
  await expect(page.getByText(/ما انحسبت/)).toHaveCount(0);
  await expect(page.getByText(/المدير كتب إن .* مو موجود/)).toBeVisible();
  await expect(page.getByRole("list").getByText("٨", { exact: true })).toBeVisible({ timeout: 15_000 });
});

test("the host can put a turn off but not take it, and whoever has it may give it up", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "اسحب وسولف");
  await press(host, "اسحب");
  const isUp = async (page: Page) => page.getByText("جاك الدور يا").isVisible();
  await expect.poll(async () => (await isUp(host)) || isUp(noura)).toBe(true);
  if (await isUp(host)) await press(host, "غيّر المتكلم");
  await expect(noura.getByText("جاك الدور يا")).toBeVisible();
  await expect(host.getByRole("button", { name: "ما أبي دوري" })).toBeHidden();
  await pressAndConfirm(noura.getByRole("button", { name: "ما أبي دوري" }));
  await expect(host.getByText("جاك الدور يا")).toBeVisible();
  await expect(host.getByRole("button", { name: "غيّر المتكلم" }), "nobody else is left").toBeHidden();
  await expect(host.getByRole("button", { name: "ما أبي دوري" })).toBeVisible();
});

test("a question about one person is gone when the button is about somebody else", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "فهد", "هيا"]);
  await choose(page, "اسحب وسولف");
  await press(page, "اسحب");
  await talkOn(page, "٨");
  await press(page, "اللي بعده");
  const bar = page.getByRole("navigation");
  const change = bar.getByRole("button", { name: "غيّر المتكلم" });
  const miss = bar.getByRole("button", { name: "مو موجود" });
  await expect(async () => {
    await change.click();
    await expect(miss).toBeVisible({ timeout: 700 });
  }).toPass();
  await miss.click();
  await expect(bar.getByRole("button", { name: "أكيد؟" })).toBeVisible();
  // why: two presses that come right after each other count as one.
  await page.waitForTimeout(500);
  await change.click();
  await expect(miss, "nobody has asked about the next one yet").toBeVisible({ timeout: 1500 });
  await expect(bar.getByRole("button", { name: "أكيد؟" })).toHaveCount(0);
});

test("the end of a lap is said out loud, and one press never opens another", async ({ page }) => {
  await page.goto("/solo");
  await page.setViewportSize({ width: 320, height: 568 });
  await addPeople(page, ["سعد", "نورة"]);
  await choose(page, "اسحب وسولف");
  await press(page, "اسحب");
  await talkOn(page, "٨");
  await expect(page.getByText(/^كملت اللفّة/)).toHaveCount(0);

  await choose(page, "المسابقة");
  await cut(page).getByRole("button", { name: "وقّفها" }).click();
  await press(page, "الفقرات");
  const tile = page.getByRole("dialog").locator('[data-segment="talk"]');
  await expect(tile.getByText("باقي دور واحد")).toBeVisible();
  await tile.getByRole("button").click();
  await expect(page.getByText(/^باقي من اللفّة: /)).toBeInViewport({ ratio: 1 });

  await press(page, "كمّلوا اللفّة");
  await talkOn(page, "٦");
  await expect(page.getByText("كملت اللفّة! وثبتت النقاط")).toBeVisible();
  const again = page.getByRole("navigation").getByRole("button", { name: "لفّة ثانية" });
  await again.click();
  await expect(page.getByRole("navigation").getByRole("button", { name: "لفّة جديدة للكل؟" })).toBeVisible();
  await expect(page.getByText("كملت اللفّة! وثبتت النقاط")).toBeVisible();
  // why: two presses that come right after each other count as one.
  await page.waitForTimeout(500);
  await page.getByRole("navigation").getByRole("button", { name: "لفّة جديدة للكل؟" }).click();
  await expect(page.getByText("الدور على")).toBeVisible();
});

test("tapping on and on after the last turn takes nobody anywhere", async ({ page }) => {
  // why: at this size a segment stands right where the big button was, so a tap too many would choose it.
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة"]);
  await choose(page, "اسحب وسولف");
  await press(page, "اسحب");
  await talkOn(page, "٨");
  await press(page, "اللي بعده");
  await press(page, /^ابدأ/);
  await press(page, "انتهى الكلام");
  await page.getByRole("group", { name: "التقييم" }).getByRole("button", { name: "٨", exact: true }).click();
  const box = await dock(page).getByRole("button", { name: "اختر فقرة" }).boundingBox();
  if (box === null) throw new Error("the big button is gone");
  const tapOn = async (left: number): Promise<void> => {
    if (left === 0) return;
    await page.touchscreen.tap(box.x + box.width * 0.2, box.y + box.height / 2);
    await page.waitForTimeout(250);
    await tapOn(left - 1);
  };
  await tapOn(10);
  await expect(page.getByRole("dialog", { name: "اختر الفقرة" })).toBeVisible();
  await expect(page.getByText("كملت اللفّة! وثبتت النقاط")).toHaveCount(1);
});

import { readFile } from "node:fs/promises";

import { expect, type Page } from "@playwright/test";

import { VERSION } from "#web/copy/releases.ts";

import { addPeople, choose, newPhone, openGame, optionsOf, press, stopRound } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";
import { OWNER_PIN } from "./start.ts";

const marksOn = (page: Page) => page.getByRole("group", { name: "التقييم" }).getByRole("button");
const cardOn = (page: Page) => page.getByRole("group", { name: "رأيك في «ملح اللمّة»" });
const rate = async (page: Page, mark: string) => marksOn(page).filter({ hasText: mark }).last().click();

// why: the boxes swing until one is chosen, and the finger does not wait for them to stand still.
const openBox = async (page: Page) => {
  await page
    .getByRole("button", { name: /^الصندوق/ })
    .first()
    .dispatchEvent("click");
  await expect(page.getByText("جائزة الفايز!")).toBeVisible();
};

// what: lets half a minute go by, after which the question comes without a box.
const waitLong = async (page: Page) => page.clock.fastForward(31_000);

const openOwnersTab = async (page: Page) => {
  await page.goto("/admin");
  await page.getByLabel("الرمز السري").fill(OWNER_PIN);
  await page.getByRole("button", { name: "ادخل" }).click();
  await page.getByRole("button", { name: "التقييم", exact: true }).click();
};

const playOne = async (host: Page, segment = "المسابقة") => {
  await choose(host, segment);
  await press(host, /ابدأ/);
  if (segment === "المسابقة") await expect(optionsOf(host)).toHaveCount(4);
  await press(host, "اكشف الجواب");
  // why: a segment counts as played once an answer in it is out, and the button is gone by then.
  await expect(host.getByRole("button", { name: "اكشف الجواب" })).toHaveCount(0);
  await stopRound(host);
};

test("an evening closes: everyone rates, the average comes out, and the owner reads it without a name", async ({
  browser,
  page,
}) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة"]);
  const [noura] = players;
  if (noura === undefined) throw new Error("the player did not arrive");
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await playOne(host);
  await host.getByRole("button", { name: "النقاط", exact: true }).click();
  await host.getByRole("button", { name: "اختم السهرة وتوّج الفايز" }).click();

  const question = noura.getByRole("heading", { name: "كم يستاهل «ملح اللمّة» من ١٠؟" });
  await expect(screen.getByText("وش في الصندوق؟")).toBeVisible();
  await openBox(host);
  // why: the prize has the eyes of everyone first, and only then are they asked about the game.
  await expect(question).toHaveCount(0);
  await expect(screen.getByText("كم يستاهل «ملح اللمّة» من ١٠؟")).toHaveCount(0);
  await expect(question).toBeVisible({ timeout: 9000 });
  await expect(screen.getByText("قيّموا من جوالاتكم")).toBeVisible();
  await rate(noura, "٩");
  await expect(host.getByText("قيّم ١ من ٢")).toBeVisible();
  const remark = `أبي أسئلة أكثر ${Date.now()}`;
  await noura.getByRole("textbox", { name: "عندك ملاحظة لصاحب «ملح اللمّة»؟" }).fill(remark);
  await noura.getByRole("button", { name: "أرسل" }).click();
  await expect(noura.getByText("وصل لصاحب «ملح اللمّة» بدون أسماء")).toBeVisible();

  await rate(host, "٦");
  await cardOn(host).getByRole("button", { name: "توزيع النقاط" }).click();
  await cardOn(host).getByRole("button", { name: "ما عندي" }).click();
  await Promise.all([host, noura, screen].map(async one => expect(one.getByText("عطيتوها ٧٫٥ من ١٠")).toBeVisible()));

  await openOwnersTab(page);
  const row = page.getByRole("listitem").filter({ hasText: remark });
  await expect(row).toContainText("لاعب عطاه ٩ من ١٠");
  await expect(page.getByRole("button", { name: VERSION })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "كل الإصدارات" }).click();
  await expect(row).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText("نورة");
  await expect(page.getByRole("listitem").filter({ hasText: "توزيع النقاط" })).toBeVisible();
});

test("the ten marks show above the host's bar on the smallest phones, upright and sideways", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  await addPeople(page, ["أبو عبدالرحمن بن عبدالعزيز", "أم عبداللطيف بنت عبدالرحمن"]);
  await playOne(page);
  await choose(page, "التتويج");
  await expect(cardOn(page)).toHaveCount(0);
  await waitLong(page);
  const expectInSight = async (width: number, height: number) => {
    await page.setViewportSize({ width, height });
    const ten = marksOn(page).filter({ hasText: "١٠" });
    await expect.poll(async () => roomAboveBar(page, ten)).toBeGreaterThanOrEqual(0);
    await expect(marksOn(page).first()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  };
  await expectInSight(360, 550);
  await expectInSight(320, 568);
  await expectInSight(568, 320);
});

test("the way to the boxes stays above the bar beside a question with many answers", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await playOne(page);
  await page.setViewportSize({ width: 568, height: 320 });
  await choose(page, "التتويج");
  await waitLong(page);
  await rate(page, "٨");
  await expect(cardOn(page).getByRole("heading", { name: "وش أكثر شي أتعبك في الإدارة؟" })).toBeVisible();
  const way = page.getByRole("button", { name: /صندوق/ }).first();
  await expect.poll(async () => roomAboveBar(page, way)).toBeGreaterThanOrEqual(0);
});

test("everyone who shares the first place is crowned, and the ten marks stay in sight", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  const names = ["سعد", "نورة", "خالد", "أم خالد", "عبدالمحسن", "ريم"];
  await addPeople(page, names);
  await page.setViewportSize({ width: 320, height: 568 });
  await press(page, "الإدارة");
  const sheet = page.getByRole("dialog");
  const give = async ([name, ...rest]: string[]): Promise<void> => {
    if (name === undefined) return;
    const row = sheet.getByRole("listitem").filter({ has: page.getByText(name, { exact: true }) });
    await row.getByRole("button", { name: "+١٠" }).click();
    await expect(row).toContainText("١٠");
    await give(rest);
  };
  await give(names);
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await choose(page, "التتويج");
  await expect(page.getByRole("heading", { name: "تعادل!" })).toBeVisible();
  await expect(page.locator("section").first().locator("> div").first().locator('use[href="#crown"]')).toHaveCount(6);
  await waitLong(page);
  await expect.poll(async () => roomAboveBar(page, marksOn(page).filter({ hasText: "١٠" }))).toBeGreaterThanOrEqual(0);
});

test("a mark that was given without a connection reaches the owner once it is back", async ({ page, browser }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "التتويج");
  await openBox(page);
  await page.context().setOffline(true);
  await rate(page, "٤");
  await cardOn(page).getByRole("button", { name: "تخطّ" }).click();
  const remark = `بدون نت ${Date.now()}`;
  await page.getByRole("textbox", { name: "عندك ملاحظة لصاحب «ملح اللمّة»؟" }).fill(remark);
  await page.getByRole("button", { name: "أرسل" }).click();
  await expect(page.getByText("يوصل أول ما يرجع")).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByText("وصل لصاحب «ملح اللمّة» بدون أسماء")).toBeVisible();
  const owner = await newPhone(browser);
  await openOwnersTab(owner);
  await expect(owner.getByRole("listitem").filter({ hasText: remark })).toContainText("مدير لمّة عطاه ٤ من ١٠");
});

test("whoever played three segments also names the one they liked least, and the owner sees both", async ({
  browser,
  page,
}) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await playOne(host);
  await playOne(host, "تخمين الكلمة");
  await playOne(host, "رتّب البيت");
  await choose(host, "التتويج");
  await openBox(host);
  await rate(host, "٩");
  await cardOn(host).getByRole("button", { name: "رتّب البيت" }).click();
  await expect(cardOn(host).getByRole("heading", { name: "وش أقل فقرة أعجبتك؟" })).toBeVisible();
  await expect(cardOn(host).getByRole("button", { name: "رتّب البيت" })).toHaveCount(0);
  await cardOn(host).getByRole("button", { name: "تخمين الكلمة" }).click();
  await expect(cardOn(host).getByRole("heading", { name: "وش أكثر شي أتعبك في الإدارة؟" })).toBeVisible();

  await openOwnersTab(page);
  const list = (name: string) => page.getByRole("region", { name }).getByRole("listitem");
  await expect(list("أكثر ٣ فقرات عجبت الناس").filter({ hasText: "رتّب البيت" })).toBeVisible();
  await expect(list("أقل ٣ فقرات عجبت الناس").filter({ hasText: "تخمين الكلمة" })).toBeVisible();
  await page.getByRole("button", { name: "الأرقام", exact: true }).click();
  await expect(list("أكثر ٣ فقرات تنلعب")).toHaveCount(3);
});

test("two taps in one place answer one question, and an answer can be changed", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "التتويج");
  await openBox(page);
  const seven = marksOn(page).filter({ hasText: "٧" });
  await seven.click({ trial: true });
  await seven.dblclick();
  await expect(cardOn(page).getByRole("heading", { name: "وش أكثر شي أتعبك في الإدارة؟" })).toBeVisible();
  await page.reload();
  await expect(cardOn(page).getByRole("heading", { name: "وش أكثر شي أتعبك في الإدارة؟" })).toBeVisible();
  await cardOn(page).getByRole("button", { name: "ولا شي" }).click();
  await cardOn(page).getByRole("button", { name: "ما عندي" }).click();
  await cardOn(page).getByRole("button", { name: "غيّر رأيك" }).click();
  await rate(page, "٨");
  await expect(page.getByText("عطيتوها ٨ من ١٠")).toBeVisible();
});

// why: a PNG tells its width and height in its first bytes.
const sharedPicture = async (page: Page) => {
  await page.getByRole("button", { name: "النقاط", exact: true }).click();
  const [picture] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "شارك النتائج صورة" }).click(),
  ]);
  await page.getByRole("button", { name: "إغلاق" }).click();
  const file = await readFile(await picture.path());
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20), bytes: file.length };
};

const rename = async (host: Page, box: string, text: string) => {
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  await sheet.getByRole("button", { name: "اللمّة", exact: true }).click();
  await sheet.getByRole("textbox", { name: box }).fill(text);
  await sheet.getByRole("button", { name: "احفظ" }).click();
  await expect(sheet.getByRole("button", { name: "احفظ" })).toBeDisabled();
  await sheet.getByRole("button", { name: "إغلاق" }).click();
};

test("the results go out as a light picture, with room for the title and the line that the host wrote", async ({
  browser,
}) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await host.evaluate(() => Object.defineProperty(navigator, "canShare", { value: undefined }));
  const plain = await sharedPicture(host);
  expect(plain.width).toBe(1080);
  expect(plain.bytes).toBeLessThan(1_500_000);

  await rename(host, "العبارة اللي تحته", "الخسران عليه العشا");
  const withLine = await sharedPicture(host);
  expect(withLine.height).toBeGreaterThan(plain.height);

  await rename(host, "عنوان اللمّة", "اجتماع العايلة السنوي في استراحة الوادي بحضور الجميع");
  expect((await sharedPicture(host)).height).toBeGreaterThan(withLine.height);
});

test("the winner is out at once on every screen, with the points of everyone below", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["نورة", "سعد"]);
  const [player = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  const row = sheet.getByRole("listitem").filter({ has: host.getByText("سعد", { exact: true }) });
  await row.getByRole("button", { name: "+١٠" }).click();
  await expect(row).toContainText("١٠");
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await choose(host, "التتويج");
  await Promise.all(
    [host, player, screen].map(async page =>
      // why: nothing may stand between the choice and the winner, and a call of the others took six seconds.
      expect(page.getByRole("main").getByRole("heading", { name: "سعد" })).toBeVisible({ timeout: 2500 })
    )
  );
  await expect(player.getByRole("main").getByRole("listitem").filter({ hasText: "نورة" })).toBeVisible();
  await expect(player.getByRole("button", { name: "شارك النتائج صورة" })).toBeVisible();
});

test("whoever is to choose a box is led to the boxes, and a page that loads meanwhile keeps the secret", async ({
  browser,
}) => {
  const { host, link } = await openGame(browser, ["سعد", "نورة"]);
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await choose(host, "التتويج");
  const lead = host.getByRole("button", { name: "اختر صندوق من الثلاثة!" });
  await host.setViewportSize({ width: 568, height: 320 });
  await expect.poll(() => roomAboveBar(host, lead)).toBeGreaterThan(0);
  const boxes = host.getByRole("button", { name: /^الصندوق/ });
  // why: an upright phone has room for the boxes under the winner until the question comes between them.
  await host.setViewportSize({ width: 320, height: 568 });
  await expect.poll(() => roomAboveBar(host, boxes.first())).toBeGreaterThan(0);
  await expect(lead).toHaveCount(0);
  await host.setViewportSize({ width: 568, height: 320 });
  await expect(cardOn(host)).toHaveCount(0);
  await expect(screen.getByText("مدير اللمّة يختار واحد")).toBeVisible();
  await expect.poll(() => roomAboveBar(host, lead)).toBeGreaterThan(0);
  await lead.click();
  await expect(boxes.first()).toBeInViewport({ ratio: 1 });
  await expect(lead).toHaveCount(0);
  await expect(host.getByText("اختر صندوق من الثلاثة!")).toBeInViewport();
  await boxes.first().dispatchEvent("click");
  await expect(screen.getByText("وش بيطلع؟")).toBeVisible();
  await screen.reload();
  await expect(screen.getByText("وش بيطلع؟")).toBeVisible({ timeout: 1900 });
  await expect(screen.getByText("جائزة الفايز!")).toBeVisible();
  await expect(host.getByText("جائزة الفايز!")).toBeVisible();
});

test("the way to the boxes stays above the host's bar, however long the names of the winners are", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  const names = ["أم عبدالرحمن الطويلة", "أبو عبدالعزيز الكبير", "أم تركي"];
  await addPeople(page, names);
  await press(page, "الإدارة");
  const sheet = page.getByRole("dialog");
  // why: the list puts whoever is ahead first, so a place in it is not the same person after a press.
  const give = async ([name, ...rest]: string[]): Promise<void> => {
    if (name === undefined) return;
    const row = sheet.getByRole("listitem").filter({ hasText: name });
    await row.getByRole("button", { name: "+١٠" }).click();
    await expect(row).toContainText("١٠");
    await give(rest);
  };
  await give(names);
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await choose(page, "التتويج");
  await expect(page.getByRole("heading", { name: "تعادل!" })).toBeVisible();
  const lead = page.getByRole("main").getByRole("button", { name: /صندوق$|صندوق!$/ });
  const ten = marksOn(page).filter({ hasText: "١٠" });
  await waitLong(page);
  const check = async ([size, ...rest]: { width: number; height: number }[]): Promise<void> => {
    if (size === undefined) return;
    await page.setViewportSize(size);
    await expect.poll(() => roomAboveBar(page, lead)).toBeGreaterThan(0);
    await expect.poll(() => roomAboveBar(page, ten)).toBeGreaterThan(0);
    await check(rest);
  };
  await check([
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 360, height: 640 },
    { width: 390, height: 664 },
  ]);
  // why: one mark is enough for the average of a table with one phone, and the boxes are still shut then.
  await ten.click();
  await expect(cardOn(page).getByRole("heading")).not.toHaveText("كم يستاهل «ملح اللمّة» من ١٠؟");
  // why: a question with many answers is taller than a phone held sideways, and the winner stands beside it.
  await page.setViewportSize({ width: 568, height: 320 });
  await expect.poll(() => roomAboveBar(page, lead)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 664 });
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(() => roomAboveBar(page, lead)).toBeGreaterThan(0);
  await lead.click();
  const box = page.getByRole("button", { name: /^الصندوق/ }).first();
  await expect(box).toBeInViewport({ ratio: 1 });
  await expect(lead).toHaveCount(0);
  await box.dispatchEvent("click");
  await expect(page.getByText("جائزة الفايز!")).toBeVisible();
  await expect(page.getByText("عطيتوها ١٠ من ١٠")).toBeVisible();
});

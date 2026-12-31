import { readFile } from "node:fs/promises";

import { expect, type Page } from "@playwright/test";

import { VERSION } from "#web/copy/releases.ts";

import { addPeople, choose, newPhone, openGame, optionsOf, press, stopRound } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";
import { OWNER_PIN } from "./start.ts";

const marksOn = (page: Page) => page.getByRole("group", { name: "التقييم" }).getByRole("button");
const cardOn = (page: Page) => page.getByRole("group", { name: "رأيك في اللعبة" });
const rate = async (page: Page, mark: string) => marksOn(page).filter({ hasText: mark }).last().click();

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

  await expect(noura.getByRole("heading", { name: "كم تستاهل اللعبة من ١٠؟" })).toBeVisible();
  await expect(screen.getByText("قيّموا من جوالاتكم")).toBeVisible();
  await rate(noura, "٩");
  await expect(host.getByText("قيّم ١ من ٢")).toBeVisible();
  const remark = `أبي أسئلة أكثر ${Date.now()}`;
  await noura.getByRole("textbox", { name: "عندك ملاحظة لصاحب اللعبة؟" }).fill(remark);
  await noura.getByRole("button", { name: "أرسل" }).click();
  await expect(noura.getByText("وصل لصاحب اللعبة بدون أسماء")).toBeVisible();

  await rate(host, "٦");
  await cardOn(host).getByRole("button", { name: "توزيع النقاط" }).click();
  await cardOn(host).getByRole("button", { name: "ما عندي" }).click();
  await Promise.all([host, noura, screen].map(async one => expect(one.getByText("عطيتوها ٧٫٥ من ١٠")).toBeVisible()));

  await openOwnersTab(page);
  const row = page.getByRole("listitem").filter({ hasText: remark });
  await expect(row).toContainText("لاعب عطاها ٩ من ١٠");
  await expect(page.getByRole("button", { name: VERSION })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "كل الإصدارات" }).click();
  await expect(row).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText("نورة");
  await expect(page.getByRole("listitem").filter({ hasText: "توزيع النقاط" })).toBeVisible();
});

test("the ten marks show above the host's bar on the smallest phones, upright and sideways", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["أبو عبدالرحمن بن عبدالعزيز", "أم عبداللطيف بنت عبدالرحمن"]);
  await playOne(page);
  await choose(page, "التتويج");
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

test("everyone who shares the first place is crowned, and the ten marks stay in sight", async ({ page }) => {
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
  await expect.poll(async () => roomAboveBar(page, marksOn(page).filter({ hasText: "١٠" }))).toBeGreaterThanOrEqual(0);
});

test("a mark that was given without a connection reaches the owner once it is back", async ({ page, browser }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "التتويج");
  await page.context().setOffline(true);
  await rate(page, "٤");
  await cardOn(page).getByRole("button", { name: "تخطَّ" }).click();
  const remark = `بدون نت ${Date.now()}`;
  await page.getByRole("textbox", { name: "عندك ملاحظة لصاحب اللعبة؟" }).fill(remark);
  await page.getByRole("button", { name: "أرسل" }).click();
  await expect(page.getByText("يوصل أول ما يرجع")).toBeVisible();
  await page.context().setOffline(false);
  await expect(page.getByText("وصل لصاحب اللعبة بدون أسماء")).toBeVisible();
  const owner = await newPhone(browser);
  await openOwnersTab(owner);
  await expect(owner.getByRole("listitem").filter({ hasText: remark })).toContainText("مدير لعبة عطاها ٤ من ١٠");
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
  await sheet.getByRole("button", { name: "اللعبة", exact: true }).click();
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

  await rename(host, "عنوان اللعبة", "اجتماع العايلة السنوي في استراحة الوادي بحضور الجميع");
  expect((await sharedPicture(host)).height).toBeGreaterThan(withLine.height);
});

test("the third and the second are called before the winner, and nothing on the page moves", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "خالد"]);
  await press(page, "الإدارة");
  const sheet = page.getByRole("dialog");
  const give = async (name: string, times: number): Promise<void> => {
    if (times === 0) return;
    await sheet.getByRole("listitem").filter({ hasText: name }).getByRole("button", { name: "+١٠" }).click();
    await page.waitForTimeout(450);
    await give(name, times - 1);
  };
  await give("نورة", 3);
  await give("خالد", 2);
  await give("سعد", 1);
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await page.clock.install();
  await choose(page, "التتويج");
  const stage = page.getByRole("main");
  await expect(stage.getByText("المركز الثالث")).toBeVisible();
  await expect(stage.getByRole("heading", { name: "نورة" })).toBeHidden();
  const before = await marksOn(page).first().boundingBox();
  await page.clock.runFor(2000);
  await expect(stage.getByText("المركز الثاني")).toBeVisible();
  await page.clock.runFor(2000);
  await expect(stage.getByText("من الفايز؟")).toBeVisible();
  await page.clock.runFor(1100);
  await expect(stage.getByRole("heading", { name: "نورة" })).toBeVisible();
  expect((await marksOn(page).first().boundingBox())?.y).toBe(before?.y);
});

test("whoever shares a place is called in full, and the points stay hidden until the winner is out", async ({
  browser,
}) => {
  const names = ["نورة", "أبو عبدالرحمن", "جدي", "سعد"];
  const { host, players, link } = await openGame(browser, names);
  const [player = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  const give = async ([name, ...rest]: string[]): Promise<void> => {
    if (name === undefined) return;
    const row = sheet.getByRole("listitem").filter({ has: host.getByText(name, { exact: true }) });
    await row.getByRole("button", { name: "+١٠" }).click();
    await expect(row).toContainText("١٠");
    await give(rest);
  };
  await give(["أبو عبدالرحمن", "جدي", "سعد"]);
  const third = sheet.getByRole("listitem").filter({ has: host.getByText("سعد", { exact: true }) });
  await third.getByRole("button", { name: "+١٠" }).click();
  await expect(third).toContainText("٢٠");
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await player.setViewportSize({ width: 320, height: 568 });
  await screen.setViewportSize({ width: 1280, height: 720 });
  // why: the call lasts a few seconds, and a slow machine that starts to look after it has begun may miss it.
  const linesOfCall = async (page: Page) =>
    page.waitForFunction(() => {
      const box = [...document.querySelectorAll('[role="status"]')].find(one =>
        one.textContent.includes("المركز الثاني")
      );
      const lines = [...(box?.querySelectorAll("p") ?? [])];
      return lines.length === 0
        ? null
        : lines.map(line => ({ text: line.textContent, isWhole: line.scrollWidth <= line.clientWidth }));
    });
  // why: the points are open before the call begins, so that no press has to land within it.
  await player.getByRole("button", { name: "النقاط", exact: true }).click();
  const points = player.getByRole("dialog", { name: "النقاط" });
  await expect(points.getByText("سعد")).toBeVisible();
  const kept = player.waitForFunction(() => {
    const words = document.querySelector('dialog[open], [role="dialog"]')?.textContent ?? "";
    return words.includes("النقاط تطلع بعد ما ينعرف الفايز") ? words : null;
  });
  const calls = Promise.all([player, screen].map(async page => (await linesOfCall(page)).jsonValue()));
  await choose(host, "التتويج");
  for (const lines of await calls) {
    expect(lines?.map(({ text }) => text).join(" ")).toContain("جدي");
    expect(lines?.every(({ isWhole }) => isWhole)).toBe(true);
  }
  expect(await (await kept).jsonValue()).not.toContain("سعد");
  await screen.reload();
  await expect(screen.getByText("المركز الأول في السهرة")).toBeVisible();
  await expect(points.getByText("سعد")).toBeVisible();
});

test("three who share the second place are called whole on a small phone held sideways", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["نورة", "فهد", "أبو عبدالرحمن", "جدي"]);
  await press(page, "الإدارة");
  const sheet = page.getByRole("dialog");
  const give = async ([name, ...rest]: string[], points: string): Promise<void> => {
    if (name === undefined) return;
    const row = sheet.getByRole("listitem").filter({ has: page.getByText(name, { exact: true }) });
    // why: two presses within 400 ms count as one.
    await page.waitForTimeout(420);
    await row.getByRole("button", { name: "+١٠" }).click();
    await expect(row).toContainText(points);
    await give(rest, points);
  };
  await give(["نورة", "فهد", "أبو عبدالرحمن", "جدي"], "١٠");
  await give(["نورة"], "٢٠");
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await page.setViewportSize({ width: 568, height: 320 });
  await choose(page, "التتويج");
  const called = page.getByRole("status").filter({ hasText: "المركز الثاني" });
  await expect(called).toContainText("جدي");
  const wordOf = async (word: string) =>
    called.getByText(word).evaluate((line, part) => {
      const [node] = line.childNodes;
      const at = line.textContent.indexOf(part);
      const range = document.createRange();
      if (node === undefined) return 0;
      range.setStart(node, at);
      range.setEnd(node, at + part.length);
      return range.getClientRects().length;
    }, word);
  expect(await wordOf("عبدالرحمن")).toBe(1);
  const words = await called.locator("p").last().boundingBox();
  const mark = await page.getByText("تقييمكم للعبة").boundingBox();
  expect((words?.y ?? 0) + (words?.height ?? 0)).toBeLessThanOrEqual(mark?.y ?? 0);
});

import { expect, type Page } from "@playwright/test";

import { aroundOne, choose, dock, newPhone, openGame, press, sitDown } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const wayOn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const namesOn = (page: Page) => page.getByRole("complementary").getByRole("listitem");
const ONE = "من جوال واحد";
const EACH = "كل واحد من جواله";

test("the host says how they play, and the page has only what that way needs", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  const invite = host.getByRole("button", { name: "أرسل الرابط للربع" });
  const box = host.getByRole("textbox", { name: "اسم اللاعب" });
  const forScreen = host.getByRole("button", { name: "على التلفزيون" });
  await expect(wayOn(host, EACH)).toHaveAttribute("aria-pressed", "true");
  await expect(invite).toBeVisible();
  await expect(box).toBeHidden();
  await expect(wayOn(noura, ONE)).toBeHidden();
  await expect(noura.getByRole("button", { name: "أرسل الرابط للربع" })).toBeVisible();
  await expect(noura.getByRole("button", { name: "على التلفزيون" })).toBeHidden();

  // why: what the host has to scroll for is what the host never finds.
  await host.setViewportSize({ width: 375, height: 553 });
  expect(await roomAboveBar(host, wayOn(host, ONE))).toBeGreaterThan(0);
  await wayOn(host, ONE).click();
  await expect(invite).toBeHidden();
  await expect.poll(async () => roomAboveBar(host, box)).toBeGreaterThan(0);
  expect(await roomAboveBar(host, forScreen)).toBeGreaterThan(0);

  await forScreen.click();
  await expect(host.getByRole("dialog").getByRole("button", { name: "أرسل رابط الشاشة" })).toBeVisible();
});

test("phones become names around one phone, and their owners come back with the phones", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  const names = namesOn(host);
  await aroundOne(host, ["جدتي"]);
  await expect(names).toHaveText([/سعد/, /نورة/, /جدتي/]);
  await expect(noura.getByText("اللعب الحين من جوال المدير، وأنت تتفرج من هنا")).toBeVisible();
  const late = await newPhone(browser, link);
  await expect(late.getByText("اللعب الحين من جوال المدير، وأنت تتفرج من هنا")).toBeVisible();
  await expect(late.getByRole("textbox", { name: "اسمك" })).toBeHidden();
  // why: a name that goes in without a sign of it gets written twice.
  const added = host.getByRole("list", { name: "اللي انضافوا" }).getByRole("listitem").first();
  await expect(added).toHaveText(/جدتي/);
  await host.setViewportSize({ width: 320, height: 568 });
  await expect.poll(async () => roomAboveBar(host, added)).toBeGreaterThan(0);
  await host.setViewportSize({ width: 568, height: 320 });
  await expect.poll(async () => roomAboveBar(host, added)).toBeGreaterThan(0);

  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(host.getByRole("group", { name: "الخيارات" }).getByRole("button").first()).toBeVisible();
  await expect(noura.getByText("تتفرج، واللعب من جوال المدير")).toBeVisible();
  await expect(host.getByText("تتفرج، واللعب من جوال المدير")).toBeHidden();
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  await expect(sheet.getByText(/^طريقة اللعب تتغيّر بعد ما تخلص الفقرة/)).toBeVisible();
  await sheet.getByRole("button", { name: "إغلاق" }).click();

  const { host: other, players: others, link: way } = await openGame(browser, ["فهد", "هيا"]);
  const [haya = other] = others;
  await aroundOne(other, ["جدتي"]);
  await wayOn(other, EACH).click();
  await expect(namesOn(other)).toHaveText([/فهد/, /هيا/]);
  await expect(haya.getByRole("button", { name: "أنت", exact: true })).toBeVisible();
  const grandma = await newPhone(browser, way);
  await sitDown(grandma, "جدتي");
});

// why: a hurried finger comes down again after the sheet is there, and long before anyone has read it.
const tapTwice = async (page: Page, x: number, y: number) => {
  await page.mouse.click(x, y);
  await page.waitForTimeout(150);
  await page.mouse.click(x, y);
};

const wordsAt = async (page: Page, x: number, y: number) =>
  page.evaluate(([left = 0, top = 0]) => document.elementFromPoint(left, top)?.closest("button")?.textContent, [x, y]);

test("two quick taps on the same place open the sheet and press nothing in it", async ({ browser }) => {
  const { host } = await openGame(browser, ["بدر"]);
  await host.setViewportSize({ width: 390, height: 664 });
  const sheet = host.getByRole("dialog");
  const box = await dock(host).getByRole("button", { name: "اختر فقرة" }).boundingBox();
  if (box === null) throw new Error("the button is not there");
  const [x, y] = [box.x + box.width / 4, box.y + box.height / 2];
  await tapTwice(host, x, y);
  await host.waitForTimeout(600);
  await expect(sheet, "no segment was chosen by the second tap").toBeVisible();
  expect(await wordsAt(host, x, y), "one lies right under the finger").toBeTruthy();
});

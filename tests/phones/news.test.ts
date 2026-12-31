import { expect, type Browser, type Page } from "@playwright/test";

import { RELEASES, titleOf, VERSION } from "#web/copy/releases.ts";

import { answersOn, choose, newPhone, openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

const [NEWEST] = RELEASES;
const sheet = (page: Page) => page.getByRole("dialog", { name: "وش الجديد؟" });
const update = (page: Page) => page.getByRole("dialog", { name: "نزل إصدار جديد!" });

const returnTo = async (page: Page) => {
  await page.evaluate(() => {
    localStorage.setItem("milh:my-name", '"سعد"');
    localStorage.removeItem("milh:seen-news");
  });
  await page.reload();
};

const returning = async (browser: Browser) => {
  const phone = await newPhone(browser);
  await returnTo(phone);
  return phone;
};

// what: the site gets a release that no open page knows, and whoever comes back to a page asks about it.
const publish = async (page: Page) => {
  const news = [
    { title: "لعبة للتجربة", text: "نزلت الحين." },
    { title: "فقرة محذوفة", text: "ما تنذكر.", segment: "kind" },
  ];
  await page.route("**/version.json", async route => route.fulfill({ json: { no: "٩٫٩٩", news } }));
};

const comeBack = async (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event("visibilitychange", { bubbles: true })));

test("whoever played an older release is shown what is new by itself, and only once", async ({ browser }) => {
  const phone = await returning(browser);
  await phone.setViewportSize({ width: 320, height: 568 });
  await expect(sheet(phone)).toBeVisible();
  await expect(sheet(phone)).toContainText((NEWEST?.news ?? []).map(titleOf).at(-1) ?? "?");
  await sheet(phone).getByRole("button", { name: "إغلاق" }).click();
  await expect(sheet(phone)).toHaveCount(0);
  await phone.reload();
  await expect(phone.getByRole("button", { name: "ابدأ لعبة جديدة" })).toBeVisible();
  await expect(sheet(phone)).toHaveCount(0);
});

test("the number of the version leads to a page with every release", async ({ browser }) => {
  const phone = await newPhone(browser);
  await phone.setViewportSize({ width: 320, height: 568 });
  await phone.getByRole("link", { name: VERSION }).click();
  await expect(phone).toHaveURL(/\/news$/);
  await expect(phone.getByRole("heading", { name: "وش الجديد؟" })).toBeVisible();
  await Promise.all(
    RELEASES.map(({ no }) => expect(phone.getByRole("region", { name: `الإصدار ${no}` })).toBeVisible())
  );
  expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await phone.getByRole("link", { name: "الصفحة الرئيسية" }).click();
  await expect(phone.getByRole("button", { name: "ابدأ لعبة جديدة" })).toBeVisible();
});

test("a newcomer is not told about changes, a player who waits is, and a host is only offered them", async ({
  browser,
}) => {
  const newcomer = await newPhone(browser);
  await expect(newcomer.getByRole("link", { name: VERSION })).toBeVisible();
  await expect(sheet(newcomer)).toHaveCount(0);

  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [player] = players;
  if (player === undefined) throw new Error("nobody came in");
  await expect(sheet(player)).toHaveCount(0);
  await Promise.all([returnTo(player), returnTo(host)]);
  await expect(sheet(player)).toBeVisible();
  const strip = host.getByRole("button", { name: /وش الجديد؟/ });
  await expect(strip).toBeVisible();
  await expect(sheet(host)).toHaveCount(0);
  await strip.click();
  await expect(sheet(host)).toBeVisible();
});

test("a page that stays open hears of a new release, and can put it off or take it", async ({ browser }) => {
  const phone = await newPhone(browser);
  // why: the page looks once when it opens, and that look has to find the release that it already knows.
  const looks = async () =>
    phone.evaluate(() => performance.getEntriesByName(`${location.origin}/version.json`).length);
  await expect.poll(looks).toBeGreaterThan(0);
  await publish(phone);
  await phone.getByLabel(/رمز اللعبة/).focus();
  await comeBack(phone);
  await expect(update(phone)).toHaveCount(0);
  await phone.getByLabel(/رمز اللعبة/).blur();
  await comeBack(phone);
  await expect(update(phone)).toContainText("لعبة للتجربة");
  await update(phone).getByRole("button", { name: "بعدين" }).click();
  await comeBack(phone);
  await expect(update(phone)).toHaveCount(0);

  await phone.reload();
  await update(phone).getByRole("button", { name: "حدّث الحين" }).click();
  await expect.poll(async () => phone.evaluate(() => localStorage.getItem("milh:seen-news"))).toBe('"٩٫٩٩"');
});

test("nobody is told about a new release in the middle of a game", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [player = host] = players;
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await answersOn(player);
  await publish(player);
  await comeBack(player);
  await player.waitForTimeout(600);
  await expect(update(player)).toHaveCount(0);
});

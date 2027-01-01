import { expect, type Browser, type Page } from "@playwright/test";

import { answersOn, choose, optionsOf, press, sitDown, stopRound } from "./game.ts";
import { lineOf } from "./line.ts";
import { test } from "./phone-test.ts";

const newListener = async (browser: Browser) => {
  const context = await browser.newContext();
  await context.addInitScript({ path: "tests/note-nasheed.js" });
  return context.newPage();
};

const openListening = async (browser: Browser, path = "/") => {
  const page = await newListener(browser);
  await page.goto(path);
  return page;
};

const PLAYS = "data-nasheed";
const pageOf = (phone: Page) => phone.locator("html");
const screenOf = (host: Page) => new URL(host.url()).search.replace("?", "/tv?");
const hintOn = (screen: Page) => screen.getByText("اضغط أي مكان ويشتغل الصوت");

const openGame = async (browser: Browser) => {
  const host = await openListening(browser);
  await host.getByRole("button", { name: "ابدأ لمّة جديدة" }).click();
  await sitDown(host, "سعد");
  return host;
};

test("the host's phone alone plays the nasheed while everyone waits, and goes on with it in the break", async ({
  browser,
}) => {
  const host = await openGame(browser);
  await expect(pageOf(host)).toHaveAttribute(PLAYS, "0");
  const noura = await openListening(browser, host.url());
  await sitDown(noura, "نورة");
  await expect(noura.getByText("ملح اللمّة").first()).toBeVisible();
  await expect(pageOf(noura)).not.toHaveAttribute(PLAYS);

  await choose(host, "المسابقة");
  await expect(host.getByRole("button", { name: /^ابدأ/ })).toBeVisible();
  await expect(pageOf(host)).toHaveAttribute(PLAYS, "0");
  await press(host, /^ابدأ/);
  await expect(pageOf(host)).not.toHaveAttribute(PLAYS);
  await expect(optionsOf(host).first()).toBeEnabled();
  await stopRound(host);
  await choose(host, "استراحة");
  await expect(pageOf(host)).toHaveAttribute(PLAYS, /^(?!0$)/);
  await expect(pageOf(noura)).not.toHaveAttribute(PLAYS);
});

test("the nasheed comes back with the results, goes on into the break, and stops for the next segment", async ({
  browser,
}) => {
  const host = await openGame(browser);
  await choose(host, "المسابقة");
  await press(host, /^ابدأ/);
  const { right } = await answersOn(host);
  await right.click();
  await expect(host.getByRole("button", { name: "التالي" })).toBeEnabled();
  await expect(pageOf(host)).not.toHaveAttribute(PLAYS);
  await stopRound(host);
  await expect(host.getByRole("heading", { name: "سعد" })).toBeVisible();
  await expect(pageOf(host)).toHaveAttribute(PLAYS);

  await pageOf(host).evaluate(page => page.setAttribute("data-first", page.dataset.nasheed ?? ""));
  await choose(host, "استراحة");
  await expect(host.getByRole("heading", { name: "ملح اللمّة" })).toBeVisible();
  const first = await pageOf(host).getAttribute("data-first");
  await expect(pageOf(host)).toHaveAttribute(PLAYS, first ?? "");
  await choose(host, "أسرع إجابة");
  await expect(pageOf(host)).toHaveAttribute(PLAYS, first ?? "");
  await press(host, /^ابدأ/);
  await expect(pageOf(host)).not.toHaveAttribute(PLAYS);
});

test("the nasheed goes on under the balloons once the host asks for it", async ({ browser }) => {
  const host = await openGame(browser);
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  await sheet.getByRole("button", { name: "الإعدادات" }).click();
  const inPlay = sheet.getByRole("group", { name: /^النشيد وقت اللعب/ });
  await expect(inPlay.getByRole("button", { name: "موقّف" })).toHaveAttribute("aria-pressed", "true");
  await inPlay.getByRole("button", { name: "شغّال" }).click();
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await choose(host, "افقع البالون");
  await press(host, /^ابدأ/);
  await expect(host.getByRole("button", { name: /^ابدأ/ })).toBeHidden();
  await expect(pageOf(host)).toHaveAttribute(PLAYS, /^(?!0$)/);
});

test("a screen takes the nasheed over, and the host turns it off there from their own phone", async ({ browser }) => {
  const host = await openGame(browser);
  await expect(pageOf(host)).toHaveAttribute(PLAYS);
  const screen = await openListening(browser, screenOf(host));
  await screen.setViewportSize({ width: 852, height: 393 });
  const hint = hintOn(screen);
  await expect(hint).toBeVisible();
  // why: a browser lets no page make a sound before it is touched, and until then the room would hear nothing at all.
  await expect(pageOf(host)).toHaveAttribute(PLAYS);
  await hint.click();
  await expect(pageOf(screen)).toHaveAttribute(PLAYS);
  await expect(pageOf(host)).not.toHaveAttribute(PLAYS);
  await expect(hint).toBeHidden();

  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  await sheet.getByRole("button", { name: "الإعدادات" }).click();
  const choice = sheet.getByRole("group", { name: "النشيد في البداية وبين الفقرات" });
  await choice.getByRole("button", { name: "موقّف" }).click();
  await expect(pageOf(screen)).not.toHaveAttribute(PLAYS);
  await choice.getByRole("button", { name: "شغّال" }).click();
  await expect(pageOf(screen)).toHaveAttribute(PLAYS);
  await screen.close();
  await expect(pageOf(host)).toHaveAttribute(PLAYS);
});

test("a screen without a connection falls silent, because the host's phone plays by then", async ({ browser }) => {
  const host = await openGame(browser);
  const screen = await newListener(browser);
  const line = await lineOf(screen);
  await screen.goto(screenOf(host));
  await screen.setViewportSize({ width: 852, height: 393 });
  await hintOn(screen).click();
  await expect(pageOf(screen)).toHaveAttribute(PLAYS);

  line.goDead();
  // why: cutting the network from a test does not tell the page of it in every engine, the way a phone does.
  await screen.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(pageOf(screen)).not.toHaveAttribute(PLAYS);
  await expect(pageOf(host)).toHaveAttribute(PLAYS);
  await line.comeBack();
  await expect(pageOf(screen)).toHaveAttribute(PLAYS);
  await expect(pageOf(host)).not.toHaveAttribute(PLAYS);
});

test("a phone that plays alone has the nasheed too, and its sound button silences it", async ({ browser }) => {
  const phone = await openListening(browser, "/solo");
  await expect(pageOf(phone)).not.toHaveAttribute(PLAYS);
  const button = phone.getByRole("button", { name: "الأصوات" });
  await button.click();
  await expect(pageOf(phone)).not.toHaveAttribute(PLAYS);
  await button.click();
  await expect(pageOf(phone)).toHaveAttribute(PLAYS);
});

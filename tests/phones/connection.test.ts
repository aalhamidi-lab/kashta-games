import { setTimeout as sleep } from "node:timers/promises";

import { expect, type Browser } from "@playwright/test";

import { answersOn, choose, newPhone, openGame, optionsOf, press, sitDown } from "./game.ts";
import { lineOf, WEAK } from "./line.ts";
import { test } from "./phone-test.ts";

test("an answer given without a connection still counts", async ({ browser, page: noura }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "خالد"]);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();

  const { right } = await answersOn(noura);
  const place = await right.boundingBox();
  line.goDead();
  await right.click();
  await expect(noura.getByText(WEAK)).toBeVisible();
  // why: the news comes while a finger is on its way to an option.
  expect(await right.boundingBox()).toEqual(place);
  await line.comeBack();
  await expect(noura.getByText(WEAK)).toBeHidden();

  const [khalid = host] = players;
  await (await answersOn(khalid)).wrong.click();
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
});

test("an answer given just as the line drops for a moment still counts", async ({ browser, page: noura }) => {
  const { host, link } = await openGame(browser, ["سعد", "خالد"]);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
  const { right } = await answersOn(noura);
  line.goDead();
  await right.click();
  await line.comeBack();
  await expect(host.getByRole("listitem").filter({ hasText: "وصل جواب نورة" })).toBeVisible();
});

test("a phone that loses its network says so within a few seconds", async ({ browser, page: noura }) => {
  const { link } = await openGame(browser, []);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  line.goDead();
  // why: cutting the network from a test does not tell the page of it in every engine, the way a phone does.
  await noura.evaluate(() => window.dispatchEvent(new Event("offline")));
  // why: a page that waits for a ping nobody answers takes at least 17 seconds.
  await expect(noura.getByText(WEAK)).toBeVisible({ timeout: 12_000 });
  await line.comeBack();
  await expect(noura.getByText(WEAK)).toBeHidden();
});

test("a connection that needs many seconds to open is given them", async ({ browser, page: noura }) => {
  const { host, link } = await openGame(browser, ["سعد", "خالد"]);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();

  line.goDead();
  await (await answersOn(noura)).right.click();
  await line.comeBack({ opensAfter: 6500 });
  await expect(noura.getByText(WEAK)).toBeVisible();
  await expect(noura.getByText(WEAK)).toBeHidden({ timeout: 20_000 });
  await press(host, "اكشف الجواب");
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
});

test("a player who reloads or changes phones keeps the seat", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const [noura = host] = players;
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
  await noura.reload();
  await expect(optionsOf(noura).first()).toBeEnabled();

  await noura.close();
  const other = await newPhone(browser, link);
  await other.getByRole("textbox", { name: "اسمك" }).fill("نورة");
  await other.getByRole("button", { name: "ادخل اللمّة" }).click();
  await other.getByRole("button", { name: "إيه، هذا أنا" }).click();
  await expect(optionsOf(other).first()).toBeEnabled();
});

test("someone else can run the game when the host does not come back", async ({ browser }) => {
  // why: a host has to be away for a whole minute before anyone may take over.
  test.setTimeout(test.info().timeout + 60_000);
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "المسابقة");
  const heading = noura.getByRole("heading", { name: "المسابقة" });
  const place = await heading.boundingBox();
  await host.close();
  const takeOver = noura.getByRole("button", { name: "أنا أكمّل الإدارة" });
  await expect(takeOver).toBeInViewport({ timeout: 80_000 });
  expect(await heading.boundingBox()).toEqual(place);
  await takeOver.click();
  await press(noura, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
});

test("a host writes the next name while the last one is still on its way", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  await host.getByRole("button", { name: "من جوال واحد" }).click();
  await host.getByRole("textbox", { name: "اسم اللاعب" }).waitFor();
  const line = await lineOf(host);
  await host.reload();
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  const box = sheet.getByRole("textbox", { name: "اسم اللاعب" });
  line.goDead();
  await box.fill("جدتي");
  await box.press("Enter");
  await box.pressSequentially("سعد");
  await line.comeBack();
  await expect(sheet.getByRole("listitem").filter({ hasText: "جدتي" })).toBeVisible();
  await expect(box).toHaveValue("سعد");
  // why: a name that is refused comes back, so that the host mends it and does not write it again.
  await box.press("Enter");
  await expect(host.getByText("الاسم «سعد» موجود، اكتب اسم ثاني")).toBeVisible();
  await expect(box).toHaveValue("سعد");
});

test("quick taps on the number of players all count on a slow line", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  const line = await lineOf(host);
  await host.reload();
  await expect(host.getByText("١ من ٨")).toBeVisible();
  await line.comeBack({ speaksAfter: 400 });
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  await sheet.getByRole("button", { name: "الإعدادات" }).click();
  await sheet.getByRole("button", { name: "زوّد" }).click({ clickCount: 4 });
  await expect(host.getByText("١ من ١٢")).toBeVisible();
});

test("moves arrive in the order they were made", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  await host.getByRole("button", { name: "من جوال واحد" }).click();
  await host.getByRole("textbox", { name: "اسم اللاعب" }).waitFor();
  const line = await lineOf(host);
  await host.reload();
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  const box = sheet.getByRole("textbox", { name: "اسم اللاعب" });
  line.goDead();
  await box.fill("جدتي");
  await box.press("Enter");
  await line.comeBack({ speaksAfter: 1500 });
  // why: by now the new line is open, and the page has not heard anything over it yet.
  await sleep(500);
  await box.fill("جدي");
  await box.press("Enter");
  await expect(sheet.getByRole("listitem")).toHaveText([/سعد/, /جدتي/, /جدي/]);
});

test("a player writes the next word while the last one is still on its way", async ({ browser, page: noura }) => {
  const { host, link } = await openGame(browser, ["سعد", "خالد"]);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  const box = noura.getByRole("textbox", { name: "اكتب الكلمة" });
  await expect(box).toBeVisible();
  line.goDead();
  await box.fill("ققق");
  await box.press("Enter");
  await box.pressSequentially("قهوة");
  await line.comeBack();
  await expect(noura.getByText("مو هي، جرّب مرة ثانية")).toBeVisible();
  await expect(box).toHaveValue("قهوة");
});

// what: a page whose own clocks a test can stop or set, the way a television does.
const openScreen = async (browser: Browser, link: string) => {
  const screen = await newPhone(browser);
  await screen.addInitScript(() => {
    const moved = { wall: 0, steady: 0 };
    const wall = Date.now.bind(Date);
    const steady = performance.now.bind(performance);
    Date.now = () => wall() + moved.wall;
    performance.now = () => steady() + moved.steady;
    window.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
      Object.assign(moved, data);
    });
  });
  await screen.goto(`/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await expect(screen.getByText("نورة").first()).toBeVisible();
  return screen;
};

const TROUBLES = [
  { name: "sets its clock back", wall: -45_000, steady: 0 },
  { name: "sets its clock ahead", wall: 45_000, steady: 0 },
  { name: "slept, and its clocks with it", wall: -45_000, steady: -45_000 },
] as const;

for (const { name, ...moved } of TROUBLES) {
  test(`a television that ${name} still counts with the phones`, async ({ browser }) => {
    const { host, link } = await openGame(browser, ["سعد", "نورة"]);
    const screen = await openScreen(browser, link);
    await choose(host, "المسابقة");
    await screen.evaluate(by => window.postMessage(by, "*"), moved);
    await press(host, /ابدأ/);
    await expect(screen.getByText("استعدوا")).toBeVisible();
    await expect(screen.locator("p[class*=number]")).toHaveText(/^[١-٣]$/);
    await expect(optionsOf(host).first()).toBeEnabled();
    await expect(screen.getByRole("timer")).toBeVisible({ timeout: 1500 });
    const times = async () => Promise.all([screen, host].map(async one => one.getByRole("timer").innerText()));
    await expect.poll(async () => new Set(await times()).size, { timeout: 4000 }).toBe(1);
  });
}

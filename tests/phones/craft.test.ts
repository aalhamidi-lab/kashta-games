import { expect, type Browser, type Page } from "@playwright/test";

import { addPeople, choose, newPhone, openGame, pageWhere, press } from "./game.ts";
import { test } from "./phone-test.ts";

const codeIn = (link: string) => new URL(link).searchParams.get("g") ?? "";

const openScreen = async (browser: Browser, link: string) => {
  const screen = await newPhone(browser, `/tv?g=${codeIn(link)}`);
  await screen.setViewportSize({ width: 852, height: 393 });
  return screen;
};

const paperOn = (page: Page) => page.getByRole("img", { name: /^ارسم هنا$|^رسمة / });
const star = (page: Page) => page.getByRole("img", { name: "النجمة" });
const startOn = (page: Page) => page.locator("main").getByRole("button", { name: "ابدأ", exact: true });

const drawLine = async (page: Page, height: number) => {
  const box = await paperOn(page).boundingBox();
  if (box === null) throw new Error("there is no paper");
  const y = box.y + box.height * height;
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, y - 30, { steps: 6 });
  await page.mouse.move(box.x + box.width * 0.8, y, { steps: 6 });
  await page.mouse.up();
};

const guess = async (page: Page, text: string) => {
  await page.getByRole("textbox", { name: "وش الرسمة؟" }).fill(text);
  await page.getByRole("button", { name: "أرسل" }).click();
};

test("one draws, the lines grow on every screen, and only whoever draws reads the word", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const screen = await openScreen(browser, link);
  const all = [host, ...players];
  await choose(host, "ارسمها");
  await press(host, "ابدأ الجولة");
  const artist = await pageWhere(all, async page => startOn(page).isVisible());
  await startOn(artist).click();
  await expect(paperOn(artist)).toBeVisible();
  const word = await artist.locator("main h2").innerText();
  const others = all.filter(page => page !== artist);
  await Promise.all(
    [...others, screen].map(async page => {
      await expect(paperOn(page)).toBeVisible();
      // why: a word such as «جوال» is also a part of what the page says anyway.
      await expect(page.getByText(word, { exact: true })).toHaveCount(0);
    })
  );

  await drawLine(artist, 0.4);
  await drawLine(artist, 0.7);
  await Promise.all([...others, screen].map(page => expect(paperOn(page)).toHaveAttribute("data-lines", "2")));
  await artist.getByRole("button", { name: "تراجع" }).click();
  await Promise.all([...others, screen].map(page => expect(paperOn(page)).toHaveAttribute("data-lines", "1")));
  // why: the whole drawing is gone with one tap, and one more tap brings it back.
  await artist.getByRole("button", { name: "امسح الكل" }).click();
  await Promise.all([...others, screen].map(page => expect(paperOn(page)).toHaveAttribute("data-lines", "0")));
  await artist.getByRole("button", { name: "تراجع" }).click();
  await Promise.all([...others, screen].map(page => expect(paperOn(page)).toHaveAttribute("data-lines", "1")));
  // why: a page that loads again in the middle of it has to find the drawing as it stands.
  await screen.reload();
  await expect(paperOn(screen)).toHaveAttribute("data-lines", "1");

  const [first = host, second = host] = others;
  await guess(first, "قنديل البحر الأزرق");
  await expect(screen.getByRole("list", { name: "محاولات الربع" })).toContainText("قنديل البحر الأزرق");
  await guess(first, word);
  await expect(first.getByText("عرفتها! لا تقولها لأحد")).toBeVisible();
  await expect(second.locator("body")).not.toContainText(word);
  await guess(second, word);
  await expect(screen.getByRole("heading", { name: word })).toBeVisible();
  await expect(paperOn(second)).toHaveAttribute("data-lines", "1");
});

test("a word leads the others to the star, which nobody else sees before the end", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const screen = await openScreen(browser, link);
  const all = [host, ...players];
  await choose(host, "قرّبت");
  await press(host, "ابدأ الجولة");
  const giver = await pageWhere(all, async page => startOn(page).isVisible());
  await startOn(giver).click();
  await expect(star(giver)).toBeVisible();
  const others = all.filter(page => page !== giver);
  await giver.getByRole("textbox", { name: "كلمتك" }).fill("المغرب");
  await giver.getByRole("button", { name: "أرسل" }).click();
  await Promise.all(
    [...others, screen].map(async page => {
      await expect(page.getByRole("heading", { name: "المغرب" })).toBeVisible();
      await expect(star(page)).toHaveCount(0);
    })
  );
  await Promise.all(
    others.map(async page => {
      const needle = page.getByRole("slider", { name: "إبرتك" });
      await needle.press("ArrowRight");
      await page.getByRole("button", { name: "ثبّتها" }).click();
    })
  );
  await Promise.all([...all, screen].map(page => expect(star(page)).toBeVisible()));
  await expect(screen.getByRole("list", { name: "إبر الربع" }).getByRole("listitem")).toHaveCount(2);
});

test("around one phone the word hides with the first line, and the name of whoever knew it is pressed", async ({
  page,
}) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "فهد"]);
  await choose(page, "ارسمها");
  await press(page, "ابدأ الجولة");
  await page.getByRole("button", { name: /^أنا .+، ابدأ$/ }).click();
  await expect(page.locator("main h2")).toHaveCount(0);
  await page.getByRole("button", { name: "شوف كلمتك لحالك" }).click();
  const word = await page.locator("main h2").innerText();
  await drawLine(page, 0.5);
  await expect(page.locator("main h2")).toHaveCount(0);
  await page.waitForTimeout(500);
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: "أحد عرفها!" }).click();
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "ارجع للرسم" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(paperOn(page)).toHaveAttribute("data-lines", "1");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "أحد عرفها!" }).click();
  await page.waitForTimeout(500);
  await page
    .getByRole("group", { name: /مين عرف/ })
    .getByRole("button")
    .first()
    .click();
  await expect(page.getByText(word)).toBeVisible();
});

test("around one phone the star is for one pair of eyes, and the needles go around", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "فهد"]);
  await choose(page, "قرّبت");
  await press(page, "ابدأ الجولة");
  await page.getByRole("button", { name: /^أنا .+، ابدأ$/ }).click();
  await expect(star(page)).toBeVisible();
  await page.getByRole("textbox", { name: "كلمتك" }).fill("الظهر");
  await page.getByRole("button", { name: "أرسل" }).click();
  await expect(star(page)).toHaveCount(0);
  const aim = async () => {
    await page.getByRole("button", { name: /^أنا / }).click();
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "ثبّتها" }).click();
  };
  await aim();
  await expect(star(page)).toHaveCount(0);
  await aim();
  await expect(star(page)).toBeVisible();
});

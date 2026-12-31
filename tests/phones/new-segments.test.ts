import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, newPhone, openGame, optionsOf, press } from "./game.ts";
import { drawLine, lettersOn, linesOn, revealLetters, tapEnds, touchesOnRow } from "./letters.ts";
import { test } from "./phone-test.ts";

const sorted = (letters: string[]) => letters.toSorted().join("");

// why: the Mac at GitHub takes seconds for each tap from outside, and a place is open for less than a minute.
const tapLetters = (page: Page, letters: string[]) =>
  page.getByRole("group", { name: "الحروف" }).evaluate((pool, order) => {
    const tiles = [...pool.querySelectorAll("button")];
    for (const letter of order) {
      const place = tiles.findIndex(({ textContent }) => textContent === letter);
      tiles.splice(place, 1)[0]?.click();
    }
  }, letters);

test("the letters of a place are put back in order by tapping", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "ربوع بلادي");
  await press(host, /ابدأ/);
  const tiles = noura.getByRole("group", { name: "الحروف" }).getByRole("button");
  await tiles.first().waitFor();
  const given = sorted(await tiles.allInnerTexts());
  const town = bank.towns.find(({ place }) => sorted(Array.from(place.replaceAll(" ", ""))) === given);
  await tapLetters(noura, Array.from((town?.place ?? "").replaceAll(" ", "")));
  await noura.getByRole("button", { name: "تأكيد الترتيب" }).click();
  await expect(noura.getByText("صح عليك!")).toBeVisible();
});

test("a prophet is named from the first clue, out of six names", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "من النبي؟");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura)).toHaveCount(6);
  const clue = (await noura.getByRole("list", { name: "التلميحات" }).getByRole("listitem").first().innerText()).trim();
  const prophet = bank.prophets.find(({ clues }) => clues[0] === clue);
  await optionsOf(noura)
    .filter({ hasText: prophet?.name ?? "" })
    .first()
    .click();
  await expect(noura.getByText("وصل جوابك")).toBeVisible();
});

test("pictures show for a moment, and then everyone picks what they saw", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "تذكّر");
  await press(host, /ابدأ/);
  await expect(noura.getByText(/قبل ما تختفي/)).toBeVisible();
  const pictures = noura.getByRole("group", { name: "الصور" }).getByRole("button");
  await expect(pictures).toHaveCount(12, { timeout: 20_000 });
  await pictures.nth(0).click();
  await pictures.nth(1).click();
  await noura.getByRole("button", { name: "تأكيد" }).click();
  await expect(noura.getByText("وصلت اختياراتك")).toBeVisible();
});

test("a finger drawn along a word finds it, and so do two taps at its ends", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "وين الكلمة؟");
  await press(host, /ابدأ/);
  const [first, second] = await linesOn(noura);
  const before = await lettersOn(noura).boundingBox();
  await drawLine(noura, first);
  await expect(noura.getByText("لقيت ١ من ٥")).toBeVisible();
  await tapEnds(noura, second);
  await expect(noura.getByText("لقيت ٢ من ٥")).toBeVisible();
  expect(await lettersOn(noura).boundingBox(), "the letters moved under the finger").toEqual(before);
  await revealLetters(host);
  await expect(noura.getByRole("status").getByText("لقيت ٢ من ٥")).toBeVisible();
  await expect(host.getByRole("status").getByText(/الأعلى: نورة، ٤ نقاط/)).toBeVisible();
});

test("a wide finger on the first row of letters does not press the buttons above it", async ({ browser }) => {
  test.skip(browser.browserType().name() !== "chromium", "only this browser lets a test say how wide a finger is");
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await host.setViewportSize({ width: 568, height: 320 });
  await choose(host, "وين الكلمة؟");
  await press(host, /ابدأ/);
  await lettersOn(host).waitFor();
  expect(await touchesOnRow(host, 0)).toEqual(Array.from({ length: 7 }, () => true));
});

test("pictures that were marked count even without «تأكيد»", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "تذكّر");
  await press(host, /ابدأ/);
  const pictures = noura.getByRole("group", { name: "الصور" }).getByRole("button");
  await expect(pictures).toHaveCount(12, { timeout: 20_000 });
  await pictures.nth(0).click();
  await pictures.nth(1).click();
  await press(host, "اكشف الجواب");
  // why: somebody whose pictures never arrived is told that they missed the question.
  await expect(noura.getByRole("status").filter({ hasText: /نقاط/ })).toBeVisible();
  await expect(noura.getByText("فاتك السؤال")).toBeHidden();
});

test("choosing the closing again keeps the boxes ready to open, on phones and on the television", async ({
  browser,
}) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  const tv = await newPhone(browser, `/tv${new URL(host.url()).search}`);
  await choose(host, "التتويج");
  await choose(host, "التتويج");
  await host.getByRole("button", { name: "الصندوق ٢" }).click();
  const boxes = tv.getByRole("region", { name: "صناديق الجائزة" });
  const prizes = boxes.getByRole("listitem").filter({ hasText: /\S/ });
  // why: the box shakes for a while first, and nobody may read the prize before the lid is off.
  await expect(boxes.getByText("وش بيطلع؟")).toBeVisible();
  expect(await prizes.count()).toBe(0);
  await expect(noura.getByText("جائزة الفايز!")).toBeVisible();
  await expect(boxes.getByText("جائزة الفايز!")).toBeVisible();
  await expect(prizes).toHaveCount(3);
});

test("the closing has three boxes, and once one is opened the others open too", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "التتويج");
  await expect(page.getByText("اختر صندوق من الثلاثة!")).toBeVisible();
  await page.getByRole("button", { name: "الصندوق ٢" }).click();
  await expect(page.getByText("جائزة الفايز!")).toBeVisible();
});

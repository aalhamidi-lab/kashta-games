import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, openGame, optionsOf, press } from "./game.ts";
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

test("a maze shows the start of a saying, four endings and arrows to steer with", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "ضب الأمثال");
  await press(host, /ابدأ/);
  await expect(noura.getByRole("img", { name: "المتاهة" })).toBeVisible();
  await expect(noura.getByRole("group", { name: "حرّك الضب" }).getByRole("button")).toHaveCount(4);
  await noura.getByRole("button", { name: "فوق" }).click();
  await expect(noura.getByText(/باقي لك/)).toBeVisible();
});

test("the closing has three boxes, and once one is opened the others open too", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "التتويج");
  await expect(page.getByText("اختر صندوق من الثلاثة!")).toBeVisible();
  await page.getByRole("button", { name: "الصندوق ٢" }).click();
  await expect(page.getByText("وهذا اللي في الصناديق الثانية")).toBeVisible();
});

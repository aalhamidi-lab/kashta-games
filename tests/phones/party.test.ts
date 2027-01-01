import { expect, type Page } from "@playwright/test";

import { aroundOne, addPeople, bank, choose, dock, newPhone, openGame, press, pressAndConfirm } from "./game.ts";
import { test } from "./phone-test.ts";

const OUT = "أنت برا السالفة";

// why: a double tap opens the card and must not close it again, so the page waits a moment before it takes the next one.
const hide = async (page: Page) => {
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "فهمت، خبّها" }).click();
};

const readCard = async (page: Page) => {
  await page.getByRole("button", { name: "ورّني كلمتي" }).click();
  const word = await page
    .getByText(/^السالفة عن: /)
    .locator("+ p")
    .innerText();
  await hide(page);
  return word;
};

// why: a host who describes or judges sees the card anyway, so the turn passes on until theirs is only to guess.
const passUntilGuessing = async (host: Page): Promise<string> => {
  const title = host.getByRole("heading", { name: /دورك توصف!|^الدور على/ });
  const text = await title.innerText();
  if (text.startsWith("الدور على") && !(await host.getByText("وأنت الحكم").isVisible())) {
    return text.replace("الدور على ", "");
  }
  await host.waitForTimeout(500);
  await press(host, "غيّر الواصف");
  await expect(title).not.toHaveText(text);
  return passUntilGuessing(host);
};

test("one of four is out of it, is found by the others and picks the word", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد", "دانة"]);
  const names = ["سعد", "نورة", "فهد", "دانة"];
  const all = [host, ...players];
  await choose(host, "برا السالفة");
  await press(host, "ابدأ الجولة");
  const words = await Promise.all(all.map(readCard));
  expect(words.filter(word => word === OUT)).toHaveLength(1);
  expect(new Set(words).size).toBe(2);
  await expect(host.getByText("سؤال ١ من ٤")).toBeVisible();
  await press(host, "صوّتوا الحين");

  const out = words.indexOf(OUT);
  const suspect = names[out] ?? "";
  await Promise.all(
    all.map(async (page, place) => {
      const name = place === out ? (names[(out + 1) % names.length] ?? "") : suspect;
      await page.getByRole("group", { name: "المشتبه فيهم" }).getByRole("button", { name }).click();
      await page.getByRole("button", { name: `أشك في ${name}` }).click();
    })
  );
  await expect(host.getByRole("heading", { name: `كشفتوا ${suspect}!` })).toBeVisible();
  await expect(host.getByRole("list", { name: "مين شك في مين" }).getByRole("listitem").first()).toHaveText(
    new RegExp(`^الأصوات على ${suspect}:`)
  );
  const word = words.find(one => one !== OUT) ?? "";
  await all[out]?.getByRole("group", { name: "الكلمات" }).getByRole("button", { name: word, exact: true }).click();
  await expect(host.getByText(`السالفة كانت «${word}»، وانعرفت في الأخير`)).toBeVisible();
  await expect(host.getByRole("listitem").filter({ hasText: suspect }).filter({ hasText: "+٥" })).toBeVisible();
});

const readInTurn = async (host: Page, left: number): Promise<void> => {
  if (left === 0) return;
  const title = host.getByRole("heading", { name: /^عطوا .+ الجوال$/ });
  const name = (await title.innerText()).replace(/^عطوا | الجوال$/g, "");
  await expect(host.getByText(/^السالفة عن: /)).toBeHidden();
  await host.waitForTimeout(500);
  await host.getByRole("button", { name: `أنا ${name}` }).click();
  await expect(host.getByText(/^السالفة عن: /)).toBeVisible();
  await hide(host);
  await readInTurn(host, left - 1);
};

test("around one phone each card opens only for whoever holds it, and no other page shows it", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  await aroundOne(host, ["نورة", "الجد"]);
  const other = await newPhone(browser, link);
  await choose(host, "برا السالفة");
  await press(host, "ابدأ الجولة");
  await readInTurn(host, 3);
  await expect(other.getByText(/السالفة عن: /)).toHaveCount(0);
  await expect(host.getByText("سؤال ١ من ٣")).toBeVisible();
});

test("words are described on one phone, given to a name and taken back by the judge", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة", "فهد"]);
  await choose(page, "قول بس لا تقول");
  await press(page, "ابدأ الجولة");
  await press(page, "ابدأ");
  const wordOn = async () => page.locator("main h2").first().innerText();
  const first = await wordOn();
  const card = bank.taboos.find(({ word }) => word === first);
  await Promise.all(
    (card?.banned ?? ["none"]).map(async one => expect(page.getByText(one, { exact: true })).toBeVisible())
  );
  const guesser = page.getByRole("group", { name: "مين عرفها أول؟" }).getByRole("button").first();
  await guesser.dblclick();
  await expect.poll(wordOn).not.toBe(first);
  await expect(page.getByRole("button", { name: "ألغِ الكلمة السابقة" })).toBeEnabled();
  // why: the page takes no second press for a moment, so that a double tap gives one word alone.
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "ألغِ الكلمة السابقة" }).click();
  await page.waitForTimeout(500);
  await guesser.click();
  await pressAndConfirm(dock(page).getByRole("button", { name: "أنهِ الدور" }));
  await expect(page.getByRole("heading", { name: "انعرفت كلمة وحدة" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: first })).toContainText("انقالت ممنوعة");
  await page.getByRole("button", { name: /^ألغِ/ }).click();
  await expect(page.getByRole("heading", { name: "ما انعرفت ولا كلمة" })).toBeVisible();
});

test("a describer whose phone is gone goes on with the host's, and nothing shows before that", async ({ browser }) => {
  const names = ["سعد", "نورة", "فهد", "دانة"];
  const { host, players } = await openGame(browser, names);
  await choose(host, "قول بس لا تقول");
  await press(host, "ابدأ الجولة");
  const speaker = await passUntilGuessing(host);
  await host.waitForTimeout(500);
  await press(host, "ابدأ");
  await players[names.indexOf(speaker) - 1]?.close();
  await expect(host.getByRole("heading", { name: `عطوا ${speaker} الجوال` })).toBeVisible({ timeout: 25_000 });
  await host.getByRole("button", { name: `أنا ${speaker}` }).click();
  await expect(host.getByRole("group", { name: "مين عرفها أول؟" })).toBeVisible();
});

test("the word is on two phones alone, and never on the television", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "فهد", "دانة"]);
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await tv.goto(link.replace("/?", "/tv?"));
  await choose(host, "قول بس لا تقول");
  await press(host, "ابدأ الجولة");
  await press(host, "ابدأ");
  await expect(tv.getByText("خمّنوا الكلمة بصوتكم")).toBeVisible();
  const label = (page: Page) => page.getByText("لا تقول", { exact: true });
  await expect
    .poll(async () =>
      (await Promise.all([host, ...players].map(async page => label(page).count()))).reduce((a, b) => a + b)
    )
    .toBe(2);
  expect(await label(tv).count()).toBe(0);
});

import { expect, type Page } from "@playwright/test";

import { addGuests, bank, choose, openGame, optionsOf, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const plain = (text: string) => text.replaceAll(/\s+/g, " ").trim();

const noteWhenOpen = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>(done => {
        const watcher = new MutationObserver(() => {
          const option = document.querySelector("[aria-label='الخيارات'] button:not([disabled])");
          if (option === null) return;
          watcher.disconnect();
          done(performance.timeOrigin + performance.now());
        });
        watcher.observe(document.body, { subtree: true, childList: true, attributes: true });
      })
  );

test("a fast question opens on every phone at the same moment", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد", "منيرة"]);
  await choose(host, "أسرع إجابة");
  const opened = Promise.all([host, ...players].map(noteWhenOpen));
  await press(host, /ابدأ/);
  const moments = await opened;
  expect(Math.max(...moments) - Math.min(...moments)).toBeLessThan(250);
  await Promise.all(players.map(page => expect(optionsOf(page)).toHaveCount(6)));
});

// why: a tall phone once had larger options as well, and they left the names under the host's bar.
test("the names of those without a phone show under an open question on a tall phone", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  await host.setViewportSize({ width: 412, height: 780 });
  await addGuests(host, ["جدتي", "أبو عبدالله"]);
  await choose(host, "أسرع إجابة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host).first()).toBeEnabled();
  const name = host.getByRole("main").getByRole("button", { name: "جدتي" });
  await expect.poll(async () => roomAboveBar(host, name)).toBeGreaterThanOrEqual(0);
});

test("the first to guess the word takes the points", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  const box = noura.getByRole("textbox", { name: "اكتب الكلمة" });
  await box.waitFor();
  const hint = plain(await noura.locator("main h2").innerText());
  const shown = await noura.getByRole("img", { name: /الكلمة:/ }).getAttribute("aria-label");
  const length = (shown ?? "").replace("الكلمة: ", "").split(" ").length;
  const found = bank.words.find(word => plain(word.hint) === hint && Array.from(word.word).length === length);

  await box.fill("غلط");
  await box.press("Enter");
  await expect(box).toHaveValue("");
  await box.fill(found?.word ?? "");
  await noura.getByRole("button", { name: "أرسل" }).click();
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
});

test("whoever has no tries left is not told to try again", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  const box = host.getByRole("textbox", { name: "اكتب الكلمة" });
  const guess = async (word: string) => {
    await box.fill(word);
    await box.press("Enter");
  };
  await guess("غلط");
  await expect(host.getByText("محاولاتك: ٢")).toBeVisible();
  await expect(host.getByText("جرّب مرة ثانية")).toBeVisible();
  await guess("غلط ثاني");
  await expect(host.getByText("محاولاتك: ١")).toBeVisible();
  await guess("غلط ثالث");
  await expect(host.getByText("خلصت محاولاتك")).toBeVisible();
  await expect(host.getByText("جرّب مرة ثانية")).toBeHidden({ timeout: 500 });
});

test("«try again» goes away when the answer comes", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  const box = noura.getByRole("textbox", { name: "اكتب الكلمة" });
  await box.waitFor();
  // why: these words leave by themselves after a while, so on this phone the time stands still.
  await noura.clock.install();
  await noura.clock.pauseAt(new Date(Date.now() + 1000));
  await box.fill("غلط");
  await box.press("Enter");
  const again = noura.getByText("جرّب مرة ثانية");
  await expect(again).toBeVisible();
  await press(host, "اكشف الجواب");
  await expect(again).toBeHidden();
});

// why: the Mac at GitHub takes seconds for each tap from outside, and a line is open for only a minute.
const tapInOrder = (page: Page, words: string[]) =>
  page.getByRole("group", { name: "الكلمات" }).evaluate((pool, order) => {
    const tiles = [...pool.querySelectorAll("button")];
    for (const word of order) {
      const place = tiles.findIndex(({ textContent }) => textContent === word);
      tiles.splice(place, 1)[0]?.click();
    }
  }, words);

test("a line of poetry is put back in order by tapping", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "رتّب البيت");
  await press(host, /ابدأ/);
  const tiles = noura.getByRole("group", { name: "الكلمات" }).getByRole("button");
  await tiles.first().waitFor();
  const sorted = (words: string[]) => words.toSorted().join("|");
  const given = sorted(await tiles.allInnerTexts());
  const line = bank.lines.map(({ halves }) => halves.join(" ").split(/\s+/)).find(words => sorted(words) === given);
  await tapInOrder(noura, line ?? []);
  await noura.getByRole("button", { name: "تأكيد الترتيب" }).click();
  await expect(noura.getByText("صح عليك!")).toBeVisible();
});

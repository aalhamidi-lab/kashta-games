import { expect, type Page } from "@playwright/test";

import { choose, openGame, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

// what: a finger that comes down just as the button under it has turned into something else.
const pressWhenItBecomes = (page: Page, name: string) =>
  page.evaluate(label => {
    const watcher = new MutationObserver(() => {
      const button = [...document.querySelectorAll("button")].find(({ textContent }) => textContent.trim() === label);
      if (button === undefined) return;
      watcher.disconnect();
      setTimeout(() => button.click(), 60);
    });
    watcher.observe(document.body, { subtree: true, childList: true, characterData: true });
  }, name);

// why: chance decides whose turn it is, so a test looks at the phones to see who listens.
const listenersAmong = async (pages: Page[]) => {
  const captions = await Promise.all(pages.map(page => page.getByText(/جاك الدور يا|الدور على/).innerText()));
  return pages.filter((_, place) => captions[place] === "الدور على");
};

test("a talk goes from the draw to the points", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  await choose(host, "اسحب وسولف");
  // why: a finger that lands twice must draw, and not start the clock before anyone has read the topic.
  await host.getByRole("navigation").getByRole("button", { name: "اسحب", exact: true }).dblclick();
  const listeners = await listenersAmong([host, ...players]);
  expect(listeners).toHaveLength(2);
  await host.waitForTimeout(600);
  await expect(host.getByRole("timer")).toBeHidden();

  await press(host, "ابدأ");
  await expect(host.getByRole("timer")).toBeVisible();
  await host.waitForTimeout(600);
  await press(host, "انتهى الكلام");
  await Promise.all(
    listeners.map((page, place) => page.getByRole("button", { name: place === 0 ? "٧" : "١٠", exact: true }).click())
  );
  await expect(host.getByText("متوسط تقييم")).toBeVisible();
  await expect(host.getByText("٨٫٥").first()).toBeVisible();
  await expect(host.getByText("باقي دورين")).toBeVisible();
});

// why: there are ten seconds to rate, and nobody should have to look for the numbers in that time.
test("every number to rate with shows at once on a small phone", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const phones = [host, ...players];
  await Promise.all(phones.map(async page => page.setViewportSize({ width: 320, height: 568 })));
  await choose(host, "اسحب وسولف");
  await press(host, "اسحب");
  const listeners = await listenersAmong(phones);
  await press(host, "ابدأ");
  await press(host, "انتهى الكلام");
  await Promise.all(
    listeners.map(async page => {
      const last = page.getByRole("group", { name: "التقييم" }).getByRole("button", { name: "١٠" });
      await expect(last).toBeInViewport({ ratio: 1 });
      // why: a press that needs no scrolling and hits nothing else is one that the host's bar does not cover.
      const before = await page.evaluate(() => scrollY);
      await last.click({ trial: true });
      expect(await page.evaluate(() => scrollY)).toBe(before);
    })
  );
});

test("a talk goes on when the host and the speaker press start together", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "اسحب وسولف");
  await press(host, "اسحب");
  // why: only one of the two has a button of their own on the page.
  const isHostSpeaking = !(await listenersAmong([host, noura])).includes(host);
  await (isHostSpeaking ? pressWhenItBecomes(host, "انتهى الكلام") : pressWhenItBecomes(noura, "انتهيت"));
  await press(host, "ابدأ");
  await expect(noura.getByRole("timer")).toBeVisible();
  await noura.waitForTimeout(700);
  await expect(noura.getByText(isHostSpeaking ? "اسمعوا لـ" : "تكلّم، الكل يسمعك")).toBeVisible();
});

test("a kind word asks for more when the host makes it harder, and all of it shows", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await choose(host, "كلمة طيبة");
  await host.getByRole("group", { name: "مستوى الصعوبة" }).getByRole("button", { name: "متوسط" }).click();
  await press(host, "اسحب");
  const extra = host.getByRole("main").getByText("ومعها موقف صار بينكم");
  await expect(extra).toBeVisible();
  const showsOn = async (width: number, height: number) => {
    await host.setViewportSize({ width, height });
    await expect.poll(async () => roomAboveBar(host, extra)).toBeGreaterThanOrEqual(0);
  };
  await showsOn(320, 568);
  await showsOn(568, 320);
  await showsOn(390, 844);
  await showsOn(390, 664);
  await press(host, "ابدأ");
  await expect(host.getByRole("timer")).toBeVisible();
  await showsOn(390, 664);
});

import { expect, test, type Page } from "@playwright/test";

import { choose, openGame, press } from "./game.ts";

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

test("a talk goes from the draw to the points", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  await choose(host, "اسحب وسولف");
  // why: a finger that lands twice must draw, and not start the clock before anyone has read the topic.
  await host.getByRole("navigation").getByRole("button", { name: "اسحب", exact: true }).dblclick();
  await expect(host.getByText("جاك الدور يا")).toBeVisible();
  await host.waitForTimeout(600);
  await expect(host.getByRole("timer")).toBeHidden();

  await press(host, "ابدأ");
  await expect(host.getByRole("timer")).toBeVisible();
  await host.waitForTimeout(600);
  await press(host, "انتهى الكلام");
  await Promise.all(
    players.map((page, place) => page.getByRole("button", { name: place === 0 ? "٧" : "١٠", exact: true }).click())
  );
  await expect(host.getByText("متوسط تقييم")).toBeVisible();
  await expect(host.getByText("٨٫٥").first()).toBeVisible();
});

test("a talk goes on when the host and the speaker press start together", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "اسحب وسولف");
  await press(host, "اسحب");
  await expect(host.getByText(/الدور/).first()).toBeVisible();
  // why: the draw is by chance, and only one of the two has a button of their own on the page.
  const isHostSpeaking = await host.getByText("جاك الدور يا").isVisible();
  await (isHostSpeaking ? pressWhenItBecomes(host, "انتهى الكلام") : pressWhenItBecomes(noura, "انتهيت"));
  await press(host, "ابدأ");
  await expect(noura.getByRole("timer")).toBeVisible();
  await noura.waitForTimeout(700);
  await expect(noura.getByText(isHostSpeaking ? "اسمعوا لـ" : "تكلّم، الكل يسمعك")).toBeVisible();
});

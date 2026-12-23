import { expect, test } from "@playwright/test";

import { choose, openGame, press } from "./game.ts";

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

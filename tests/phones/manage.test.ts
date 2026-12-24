import { expect } from "@playwright/test";

import { openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

test("points given twice in a row go to the same person", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  // why: on a tall page the sheet grows upwards and hides the trouble, so the page is as short as a small phone's.
  await host.setViewportSize({ width: 375, height: 560 });
  await press(host, "الإدارة");
  const tools = host.getByRole("dialog");
  const row = tools.getByRole("listitem").filter({ hasText: "نورة" });
  const plus = row.getByRole("button", { name: "+١٠" });
  await plus.click({ trial: true });
  const { x, y, width, height } = (await plus.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
  await plus.click();
  await expect(tools.getByText("تراجع عن +١٠ لـنورة")).toBeVisible();
  // why: the finger comes down where the button was, not where it may have moved to.
  await host.mouse.click(x + width / 2, y + height / 2);
  await expect(row).toContainText("٢٠");
});

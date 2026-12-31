import { expect, type Page } from "@playwright/test";

import { addPeople, choose, openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

const write = async (page: Page, text: string) => {
  await page.getByRole("textbox", { name: "تكملتك" }).fill(text);
  await page.getByRole("button", { name: "أرسل" }).click();
};

const answers = (page: Page) => page.getByRole("group", { name: "الأجوبة" });

const pick = async (page: Page, text: string) => {
  await answers(page).getByRole("button", { name: text }).click();
  await page.getByRole("button", { name: "هذي الأطرف" }).click();
};

test("three complete the sentence, and the funniest comes out last with its writer", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const [noura = host, fahd = host] = players;
  await choose(host, "ضحّكنا!");
  await press(host, "ابدأ الجولة");
  await write(noura, "نعال عمي");
  await expect(noura.getByText("وصلت تكملتك! ننتظر الباقين")).toBeVisible();
  await write(host, "بعير يبتسم");
  await write(fahd, "كبسة باردة");

  const checked = host.getByRole("list", { name: "التكملات قبل ما تطلع" });
  await expect(checked.getByRole("listitem")).toHaveCount(3);
  await expect(noura.getByText("كبسة باردة")).toBeHidden();
  await host.waitForTimeout(500);
  await press(host, "اعرضها للكل");

  await expect(answers(noura).getByRole("button", { name: "نعال عمي" })).toBeDisabled();
  await expect(answers(noura).getByText("تكملتك", { exact: true })).toBeVisible();
  await pick(noura, "بعير يبتسم");
  await pick(host, "نعال عمي");
  await pick(fahd, "نعال عمي");
  // why: the words of the wait were once as dark as the card under them.
  const waiting = noura.getByText("والأطرف…");
  await expect(waiting).toBeAttached();
  await expect(waiting).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(noura.getByText("تكملتك أخذت صوتين!")).toBeVisible();
  await expect(host.getByText("من نورة، ضحّكت سعد وفهد")).toBeVisible();
  await expect(host.getByRole("list", { name: "باقي التكملات" }).getByRole("listitem")).toHaveCount(2);
  await host.waitForTimeout(500);
  await press(host, "الموقف الجاي");
  await expect(noura.getByRole("textbox", { name: "تكملتك" })).toBeVisible();
});

test("one phone goes around with the sentence", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "فهد"]);
  await choose(page, "ضحّكنا!");
  await press(page, "ابدأ الجولة");
  const writeAll = async ([name, ...rest]: string[]): Promise<void> => {
    if (name === undefined) return;
    await page.getByRole("button", { name: `أنا ${name}` }).click();
    await write(page, `تكملة ${name}`);
    if (rest.length > 0) await expect(page.getByText(`تكملة ${name}`, { exact: true })).toBeHidden();
    await page.waitForTimeout(500);
    await writeAll(rest);
  };
  await writeAll(["سعد", "نورة", "فهد"]);
  await expect(page.getByRole("list", { name: "التكملات قبل ما تطلع" })).toBeVisible();
});

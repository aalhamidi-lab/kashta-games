import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

const truthFor = async (page: Page) => {
  const text = await page.getByRole("heading", { level: 2 }).first().innerText();
  return bank.bluffs.find(bluff => bluff.text === text)?.answer ?? "";
};

const write = async (page: Page, text: string) => {
  await page.getByRole("textbox", { name: "جوابك اللي تخدعهم فيه" }).fill(text);
  await page.getByRole("button", { name: "أرسل" }).click();
};

const answers = (page: Page) => page.getByRole("group", { name: "الأجوبة" });

const pick = async (page: Page, text: string) => {
  await answers(page).getByRole("button", { name: text }).click();
  await page.getByRole("button", { name: "هذا هو الصحيح" }).click();
};

test("three write lies, the host takes one away, and each is paid for who believed it", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const [noura = host, fahd = host] = players;
  await choose(host, "مشّها عليهم!");
  await press(host, "ابدأ الجولة");
  await expect(host.getByRole("textbox", { name: "جوابك اللي تخدعهم فيه" })).toBeVisible();
  const truth = await truthFor(host);
  await write(noura, truth);
  await expect(noura.getByText("هذا هو الجواب الصحيح!")).toBeVisible();
  await write(noura, "كذبة نورة");
  await expect(noura.getByText("وصل جوابك! ننتظر الباقين")).toBeVisible();
  await write(host, "كذبة سعد");
  await write(fahd, "كذبة فهد");

  const checked = host.getByRole("list", { name: "الأجوبة قبل ما تطلع" });
  await expect(checked.getByRole("listitem")).toHaveCount(4);
  await expect(noura.getByText("كذبة فهد")).toBeHidden();
  const drop = checked.getByRole("listitem").filter({ hasText: "كذبة فهد" }).getByRole("button");
  await drop.click();
  await expect(drop).toHaveText("رجّعه");
  await host.waitForTimeout(500);
  await press(host, "اعرضها للكل");

  await expect(answers(noura).getByRole("button", { name: "كذبة نورة" })).toBeDisabled();
  await expect(answers(noura).getByText("كذبة فهد")).toBeHidden();
  await pick(noura, truth);
  await pick(host, "كذبة نورة");
  await pick(fahd, "كذبة نورة");
  await expect(noura.getByText("جوابك صح، وكذبتك مشت على اثنين!")).toBeVisible();
  const lie = host.getByRole("list", { name: "الأجوبة المخترعة" }).getByRole("listitem").first();
  await expect(lie).toContainText("كذبة نورة");
  await expect(lie).toContainText("من نورة");
  await host.waitForTimeout(500);
  await press(host, "السؤال الجاي");
  await expect(noura.getByRole("textbox", { name: "جوابك اللي تخدعهم فيه" })).toBeVisible();
});

test("one phone goes around, and covers what was written before it is handed on", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "فهد"]);
  await choose(page, "مشّها عليهم!");
  await press(page, "ابدأ الجولة");
  const names = ["سعد", "نورة", "فهد"];
  const writeAll = async ([name, ...rest]: string[]): Promise<void> => {
    if (name === undefined) return;
    await page.getByRole("button", { name: `أنا ${name}` }).click();
    await write(page, `كذبة ${name}`);
    if (rest.length > 0) await expect(page.getByText(`كذبة ${name}`, { exact: true })).toBeHidden();
    await page.waitForTimeout(500);
    await writeAll(rest);
  };
  await writeAll(names);
  await expect(page.getByRole("list", { name: "الأجوبة قبل ما تطلع" })).toBeVisible();
});

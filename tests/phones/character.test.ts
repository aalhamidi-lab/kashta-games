import { expect, type Page } from "@playwright/test";

import { aroundOne, choose, newPhone, openGame, press, sitDown } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const characters = (page: Page) => page.getByRole("dialog").getByRole("group", { name: "الشخصيات" });
const mine = (page: Page) => characters(page).getByRole("button", { pressed: true });

// what: takes a character nobody else has, and gives back its name.
const takeAnother = async (page: Page) => {
  const free = characters(page).locator("button:enabled[aria-pressed=false]").first();
  const name = (await free.getAttribute("aria-label")) ?? "";
  await free.click();
  await expect(mine(page)).toHaveAccessibleName(name);
  return name;
};

test("a player who waits for the game is offered another character", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  // why: the host of a small phone still has to see the button that calls everybody.
  await host.setViewportSize({ width: 375, height: 667 });
  expect(await roomAboveBar(host, host.getByRole("button", { name: "أرسل الرابط للربع" }))).toBeGreaterThan(0);
  await noura.getByRole("button", { name: "عدّلهم" }).click();
  await noura.setViewportSize({ width: 320, height: 568 });
  const sides = await characters(noura)
    .getByRole("button")
    .evaluateAll(all => all.map(one => one.getBoundingClientRect()).flatMap(({ left, right }) => [left, right]));
  expect(Math.min(...sides)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...sides)).toBeLessThanOrEqual(320);
  const taken = await takeAnother(noura);

  await host.getByRole("button", { name: "عدّلهم" }).click();
  await expect(characters(host).getByRole("button", { name: taken, exact: true })).toBeDisabled();
});

test("a wrong name is put right by its owner, and by the host around one phone", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نوره"]);
  const [noura = host] = players;
  const screen = await newPhone(browser, link.replace("?g=", "tv?g="));
  const names = screen.getByRole("list", { name: "اللاعبين", exact: true });
  await expect(names).toContainText("نوره");

  const rename = async (page: Page, name: string) => {
    await page.getByRole("dialog").getByRole("textbox", { name: "الاسم الجديد" }).fill(name);
    await page.getByRole("dialog").getByRole("button", { name: "احفظ" }).click();
  };
  await noura.getByRole("button", { name: "عدّلهم" }).click();
  // why: the second button opens over the first, and a press there within 600 ms counts as a double tap.
  await noura.waitForTimeout(700);
  await noura.getByRole("button", { name: "عدّل اسمك" }).click();
  await rename(noura, "سعد");
  await expect(noura.getByText("الاسم «سعد» موجود، اكتب اسم ثاني")).toBeVisible();
  await rename(noura, "أم فهد");
  await expect(names).toContainText("أم فهد");

  await aroundOne(host, ["جدي"]);
  await press(host, "الإدارة");
  const grandpa = host.getByRole("dialog").getByRole("listitem").filter({ hasText: "جدي" });
  await grandpa.getByRole("button", { name: "عدّل الاسم" }).click();
  await rename(host, "جدي صالح");
  await expect(screen.getByRole("complementary")).toContainText("جدي صالح");
});

test("a player who comes in the middle of a segment finds the characters behind their own face", async ({
  browser,
}) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  await choose(host, "المسابقة");
  const late = await newPhone(browser, link);
  await sitDown(late, "خالد");
  await late.getByRole("button", { name: "أنت", exact: true }).click();
  await takeAnother(late);
});

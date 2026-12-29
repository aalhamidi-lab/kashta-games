import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, dock, openGame, optionsOf, press, pressAndConfirm } from "./game.ts";
import { test } from "./phone-test.ts";

const questionOf = async (page: Page) => page.getByRole("heading", { level: 2 }).last().innerText();

// why: whoever holds the bomb has the options, and nobody else does.
const answer = async (page: Page, isRight: boolean) => {
  const text = await questionOf(page);
  const right = bank.bombs.find(bomb => bomb.text === text)?.answer ?? "";
  const options = optionsOf(page);
  const letters = await options.evaluateAll(all => all.map(option => option.textContent.slice(1)));
  const place = letters.indexOf(right);
  await options.nth(isRight ? place : (place + 1) % letters.length).click();
};

const holderAmong = async (pages: Page[]) => {
  const held = await Promise.all(pages.map(page => page.getByText("القنبلة عندك!").isVisible()));
  const page = pages[held.indexOf(true)];
  if (page === undefined) throw new Error("nobody holds the bomb");
  return page;
};

test("a right answer passes the bomb on, and a wrong one keeps it for two seconds", async ({ browser }) => {
  // why: a bomb keeps its secret for most of a minute.
  test.slow();
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const all = [host, ...players];
  await choose(host, "القنبلة");
  await press(host, "ابدأ الجولة");
  await host.waitForTimeout(500);
  await press(host, "ولّعها");
  await expect(host.getByText(/^القنبلة عند/)).toBeVisible();

  const first = await holderAmong(all);
  await answer(first, false);
  await expect(first.getByText("غلط! لحظة ويطلع سؤال ثاني")).toBeVisible();
  await expect(first.getByText("القنبلة عندك!")).toBeVisible();
  await expect(optionsOf(first).first()).toBeEnabled();
  await answer(first, true);
  await expect(first.getByText("القنبلة عندك!")).toBeHidden();
  const second = await holderAmong(all);
  expect(second).not.toBe(first);

  await host.waitForTimeout(500);
  const pass = dock(host).getByRole("button", { name: "مرّرها للي بعده" });
  // why: a host who holds it has to answer like everyone else.
  if (second === host) {
    await expect(pass).toBeDisabled();
    await answer(second, true);
  } else {
    await pressAndConfirm(pass);
  }
  await expect(second.getByText("القنبلة عندك!")).toBeHidden();
  await expect(host.getByText(/^انفجرت عند/)).toBeVisible({ timeout: 60_000 });
  await expect(host.getByRole("list", { name: "نقاط هذي القنبلة" }).getByRole("listitem")).toHaveCount(3);
  await expect(dock(host).getByRole("button", { name: "القنبلة الجاية" })).toBeVisible();
});

test("one phone is the bomb, and names whoever it goes to", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة"]);
  await choose(page, "القنبلة");
  await press(page, "ابدأ الجولة");
  await page.waitForTimeout(500);
  await press(page, "ولّعها");
  const title = page.getByText(/^القنبلة عند/);
  const before = await title.innerText();
  await answer(page, true);
  await expect(title).not.toHaveText(before);
});

import { randomInt } from "node:crypto";

import { expect, type Page } from "@playwright/test";

import { newPhone, openGame, sitDown } from "./game.ts";
import { test } from "./phone-test.ts";

// why: every test shares one site, and another run of this one may still have its code there.
const ownCode = (word: string) => `${word}${randomInt(200, 999)}`;

const write = async (host: Page, code: string) => {
  await host.getByRole("textbox", { name: "الرمز الجديد" }).fill(code);
  await host.getByRole("button", { name: "احفظ الرمز" }).click();
};

test("a host gives the game a code of their own, and friends come in by typing it", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["بدر"]);
  const screen = await newPhone(browser, link.replace("/?", "/tv?"));
  const code = ownCode("AHLY");
  await host.getByRole("button", { name: "غيّر الرمز" }).click();
  await write(host, "أهلي");
  await expect(host.getByText("اكتبه بالإنجليزي، مثل AHLY1")).toBeVisible();
  await write(host, code.toLowerCase());
  await expect(host.getByRole("img", { name: `رمز اللعبة ${code}` })).toBeVisible();
  await expect(screen.getByLabel(`رمز اللعبة ${code}`)).toBeVisible();

  const friend = await newPhone(browser);
  await friend.getByRole("textbox", { name: "رمز اللعبة" }).fill(code.toLowerCase());
  await friend.getByRole("button", { name: "ادخل" }).click();
  await expect(friend.getByText("سهرة بدر")).toBeVisible();
  await sitDown(friend, "نورة");
  await expect(host.getByRole("button", { name: "غيّر الرمز" })).toBeHidden();

  const late = await newPhone(browser, link);
  await expect(late.getByText("سهرة بدر")).toBeVisible();
  await host.goto("/");
  await expect(host.getByRole("link", { name: new RegExp(code) })).toHaveCount(1);
  await expect(host.getByText("كنت تلعب في").locator("..").getByRole("listitem")).toHaveCount(1);
});

test("a taken code offers another one, and the host's own old evening asks first", async ({ browser }) => {
  const { host } = await openGame(browser, ["بدر"]);
  const code = ownCode("NASR");
  await host.getByRole("button", { name: "غيّر الرمز" }).click();
  await write(host, code);
  await expect(host.getByRole("img", { name: `رمز اللعبة ${code}` })).toBeVisible();

  const { host: other } = await openGame(browser, ["سعد"]);
  await other.getByRole("button", { name: "غيّر الرمز" }).click();
  await write(other, code);
  await expect(other.getByText("مستخدم الحين في سهرة ثانية")).toBeVisible();
  await expect(other.getByRole("textbox", { name: "الرمز الجديد" })).toHaveValue(code);
  await other.getByRole("button", { name: /خلّه/ }).click();
  await expect(other.getByRole("img", { name: /رمز اللعبة NASR\d\d$/ })).toBeVisible();

  await host.goto("/");
  await host.getByRole("button", { name: "ابدأ لعبة جديدة" }).click();
  await sitDown(host, "بدر");
  await host.getByRole("button", { name: "غيّر الرمز" }).click();
  await write(host, code);
  await host.getByRole("button", { name: "إيه، اقفل القديمة" }).click();
  await expect(host.getByRole("img", { name: `رمز اللعبة ${code}` })).toBeVisible();
});

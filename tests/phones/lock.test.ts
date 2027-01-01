import { expect, test } from "@playwright/test";

import { aroundOne, choose, newPhone, openGame, sitDown } from "./game.ts";

const KEY = "4821";

test("a number on the door keeps out whoever guessed the code, and the link brings its own number", async ({
  browser,
}) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  const code = new URL(link).searchParams.get("g") ?? "";
  const stranger = await newPhone(browser, link);
  await stranger.getByRole("button", { name: "أتفرج بس" }).click();
  await expect(host.getByText("المتفرجين الحين: جوال واحد")).toBeVisible();
  await expect(host.getByRole("button", { name: /النقاط/ })).toContainText("١");

  await host.getByRole("button", { name: "رقم سري للدخول" }).click();
  const sheet = host.getByRole("dialog");
  const box = sheet.getByRole("textbox", { name: "الرقم السري" });
  await expect(box).toHaveValue(/^\d{4}$/);
  await box.fill("٤٨٢");
  await sheet.getByRole("button", { name: "شغّل الرقم" }).click();
  await expect(sheet.getByText("الرقم السري ٤ أرقام")).toBeVisible();
  await box.fill("٤٨٢١");
  await sheet.getByRole("button", { name: "شغّل الرقم" }).click();
  await expect(sheet).toBeHidden();
  await expect(host.getByText(`الرقم السري ${KEY}`, { exact: true })).toBeVisible();
  await expect(stranger.getByRole("heading", { name: "اللعبة برقم سري" })).toBeVisible();
  await expect(host.getByText("المتفرجين الحين")).toBeHidden();

  const friend = await newPhone(browser, `${link}&k=${KEY}`);
  await sitDown(friend, "نورة");
  await stranger.getByRole("textbox", { name: "الرقم السري" }).fill(KEY);
  await stranger.getByRole("button", { name: "ادخل" }).click();
  await expect(stranger.getByRole("button", { name: "النقاط" }).or(stranger.getByLabel("اسمك")).first()).toBeVisible();

  const screen = await newPhone(browser, `/tv?g=${code}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await screen.getByRole("textbox", { name: "الرقم السري" }).fill(KEY);
  await screen.getByRole("button", { name: "اعرض اللعبة" }).click();
  await expect(screen.getByLabel("باركود رابط اللعبة")).toBeVisible();
});

test("whoever waits outside is let in by itself once the host takes the number off", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  const code = new URL(link).searchParams.get("g") ?? "";
  const screen = await newPhone(browser, `/tv?g=${code}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await expect(screen.getByLabel("باركود رابط اللعبة")).toBeVisible();
  const watcher = await newPhone(browser, link);
  await watcher.getByRole("button", { name: "أتفرج بس" }).click();

  await host.getByRole("button", { name: "رقم سري للدخول" }).click();
  await host.getByRole("dialog").getByRole("button", { name: "شغّل الرقم" }).click();
  const box = watcher.getByRole("textbox", { name: "الرقم السري" });
  await box.fill("0000");
  await watcher.getByRole("button", { name: "ادخل" }).click();
  await expect(watcher.getByRole("heading", { name: "الرقم غلط" })).toBeVisible();
  await expect(screen.getByRole("textbox", { name: "الرقم السري" })).toBeVisible();
  // why: the page asks again now and then by itself, and neither the message nor what is being typed may change.
  await box.fill("12");
  await watcher.waitForTimeout(6000);
  await expect(box).toHaveValue("12");
  await expect(watcher.getByRole("heading", { name: "الرقم غلط" })).toBeVisible();

  await host.getByRole("button", { name: "الرقم السري شغّال" }).click();
  await host.getByRole("dialog").getByRole("button", { name: "شيل الرقم" }).click();
  await expect(screen.getByLabel("باركود رابط اللعبة")).toBeVisible({ timeout: 12_000 });
  await expect(box).toBeHidden({ timeout: 12_000 });
});

test("a guesser hears that one try is left, and then the door shuts", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  await aroundOne(host, ["ماما"]);
  await choose(host, "المسابقة");
  const guesser = await newPhone(browser, "/?g=XQZ11");
  await expect(guesser.getByRole("heading", { name: "وين راحت؟" })).toBeVisible();
  await guesser.goto("/?g=XQZ12");
  await expect(guesser.getByRole("heading", { name: "وين راحت؟" })).toBeVisible();
  // why: coming back to the page must not use up a try by itself.
  await guesser.evaluate(() => window.dispatchEvent(new Event("online")));
  await guesser.goto("/?g=XQZ13");
  await expect(guesser.getByRole("heading", { name: "وين راحت؟" })).toBeVisible();
  await guesser.goto("/?g=XQZ14");
  await expect(guesser.getByRole("heading", { name: "باقي محاولة وحدة!" })).toBeVisible();
  await guesser.goto("/?g=XQZ15");
  await expect(guesser.getByRole("heading", { name: "انقفل الدخول" })).toBeVisible();
  await guesser.goto(link);
  await expect(guesser.getByRole("heading", { name: "انقفل الدخول" })).toBeVisible();
  await host.reload();
  await expect(host.getByRole("navigation")).toBeVisible();
});

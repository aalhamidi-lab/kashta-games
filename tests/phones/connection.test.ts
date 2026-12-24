import { setTimeout as sleep } from "node:timers/promises";

import { expect, type Page, type WebSocketRoute } from "@playwright/test";

import { answersOn, choose, newPhone, openGame, optionsOf, press, sitDown } from "./game.ts";
import { test } from "./phone-test.ts";

const WEAK = "الاتصال ضعيف";

// what: a phone line that can go dead without telling anybody, the way it does between two hills.
const lineOf = async (page: Page) => {
  const line = { isDead: false, opensAfter: 0 };
  const sockets = new Set<WebSocketRoute>();
  await page.routeWebSocket(/\/live/, async socket => {
    if (line.isDead) {
      await socket.close();
      return;
    }
    await sleep(line.opensAfter);
    const server = socket.connectToServer();
    socket.onMessage(message => {
      if (!line.isDead) server.send(message);
    });
    server.onMessage(message => {
      if (!line.isDead) socket.send(message);
    });
    sockets.add(socket);
  });
  const comeBack = async (opensAfter = 0) => {
    Object.assign(line, { isDead: false, opensAfter });
    await Promise.all([...sockets].map(socket => socket.close()));
  };
  return { goDead: () => Object.assign(line, { isDead: true }), comeBack };
};

test("an answer given without a connection still counts", async ({ browser, page: noura }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "خالد"]);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();

  const { right } = await answersOn(noura);
  const place = await right.boundingBox();
  line.goDead();
  await right.click();
  await expect(noura.getByText(WEAK)).toBeVisible();
  // why: the news comes while a finger is on its way to an option.
  expect(await right.boundingBox()).toEqual(place);
  await line.comeBack();
  await expect(noura.getByText(WEAK)).toBeHidden();

  const [khalid = host] = players;
  await (await answersOn(khalid)).wrong.click();
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
});

test("a phone that loses its network says so within a few seconds", async ({ browser, page: noura }) => {
  const { link } = await openGame(browser, []);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  line.goDead();
  // why: cutting the network from a test does not tell the page of it in every engine, the way a phone does.
  await noura.evaluate(() => window.dispatchEvent(new Event("offline")));
  // why: a page that waits for a ping nobody answers takes at least 17 seconds.
  await expect(noura.getByText(WEAK)).toBeVisible({ timeout: 12_000 });
  await line.comeBack();
  await expect(noura.getByText(WEAK)).toBeHidden();
});

test("a connection that needs many seconds to open is given them", async ({ browser, page: noura }) => {
  const { host, link } = await openGame(browser, ["سعد", "خالد"]);
  const line = await lineOf(noura);
  await noura.goto(link);
  await sitDown(noura, "نورة");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();

  line.goDead();
  await (await answersOn(noura)).right.click();
  await line.comeBack(6500);
  await expect(noura.getByText(WEAK)).toBeVisible();
  await expect(noura.getByText(WEAK)).toBeHidden({ timeout: 20_000 });
  await press(host, "اكشف الجواب");
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
});

test("a player who reloads or changes phones keeps the seat", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const [noura = host] = players;
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
  await noura.reload();
  await expect(optionsOf(noura).first()).toBeEnabled();

  await noura.close();
  const other = await newPhone(browser, link);
  await other.getByRole("textbox", { name: "اسمك" }).fill("نورة");
  await other.getByRole("button", { name: "ادخل اللعبة" }).click();
  await other.getByRole("button", { name: "إيه، أنا هو" }).click();
  await expect(optionsOf(other).first()).toBeEnabled();
});

test("someone else can run the game when the host does not come back", async ({ browser }) => {
  // why: a host has to be away for a whole minute before anyone may take over.
  test.setTimeout(test.info().timeout + 60_000);
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await choose(host, "المسابقة");
  const heading = noura.getByRole("heading", { name: "المسابقة" });
  const place = await heading.boundingBox();
  await host.close();
  const takeOver = noura.getByRole("button", { name: "أنا أكمّل الإدارة" });
  await expect(takeOver).toBeInViewport({ timeout: 80_000 });
  expect(await heading.boundingBox()).toEqual(place);
  await takeOver.click();
  await press(noura, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
});

import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, dock, newPhone, openGame, press, pressAndConfirm } from "./game.ts";
import { test } from "./phone-test.ts";

const truthFor = async (page: Page) => {
  const text = await page.getByRole("heading", { level: 2 }).first().innerText();
  return bank.bluffs.find(bluff => bluff.text === text)?.answer ?? "";
};

const write = async (page: Page, text: string) => {
  await page.getByRole("textbox", { name: "جوابك المخترع" }).fill(text);
  await page.getByRole("button", { name: "أرسل" }).click();
};

const answers = (page: Page) => page.getByRole("group", { name: "الأجوبة" });

const pick = async (page: Page, text: string) => {
  await answers(page).getByRole("button", { name: text }).click();
  await page.getByRole("button", { name: "هذا هو الصحيح" }).click();
};

test("three write lies, all see them at once, and each is paid for who believed it", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const [noura = host, fahd = host] = players;
  await choose(host, "مشّها عليهم!");
  await press(host, "ابدأ الجولة");
  await expect(host.getByRole("textbox", { name: "جوابك المخترع" })).toBeVisible();
  const truth = await truthFor(host);
  await write(noura, truth);
  await expect(noura.getByText("هذا هو الجواب الصحيح!")).toBeVisible();
  await write(noura, "جواب نورة");
  await expect(noura.getByText("وصل جوابك! ننتظر الباقين")).toBeVisible();
  await write(host, "جواب سعد");
  await write(fahd, "جواب فهد");

  // why: the host plays too, so what the others wrote comes to every phone at once.
  await expect(answers(host).getByRole("button")).toHaveCount(4);
  await expect(answers(noura).getByRole("button", { name: "جواب نورة" })).toBeDisabled();
  await answers(host).getByRole("button", { name: "جواب نورة" }).click();
  const send = await host.getByRole("button", { name: "هذا هو الصحيح" }).boundingBox();
  const bar = await host.getByRole("navigation", { name: "أدوات المدير" }).boundingBox();
  expect((send?.y ?? 0) + (send?.height ?? 0), "the bar does not lie over the button").toBeLessThanOrEqual(bar?.y ?? 0);
  await pick(noura, truth);
  await pick(host, "جواب نورة");
  await pick(fahd, "جواب نورة");
  await expect(noura.getByText("جوابك صح، وجوابك المخترع مشى على اثنين، وأخذت ١١ نقطة!")).toBeVisible();
  const lie = host.getByRole("list", { name: "الأجوبة المخترعة" }).getByRole("listitem").first();
  await expect(lie).toContainText("جواب نورة");
  await expect(lie).toContainText("من نورة");
  await host.waitForTimeout(500);
  await press(host, "السؤال الجاي");
  await expect(noura.getByRole("textbox", { name: "جوابك المخترع" })).toBeVisible();
});

test("two who say the same in other words stand there as one, and only they are told", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const [noura = host, fahd = host] = players;
  await choose(host, "مشّها عليهم!");
  await press(host, "ابدأ الجولة");
  await write(noura, "حوت كبير يطير");
  await write(host, "حوت يطير");
  await write(fahd, "مظلات");
  const told = "فيه غيرك كتب نفس الفكرة، فصار جوابكم واحد";
  const own = answers(noura).getByRole("button", { name: "حوت يطير" });
  await expect(own).toBeDisabled();
  await expect(own).toContainText("جوابك");
  await expect(answers(noura).getByRole("button", { name: "حوت" })).toHaveCount(1);
  await expect(noura.getByText(told)).toBeVisible();
  await expect(host.getByText(told)).toBeVisible();
  await expect(fahd.getByText(told)).toBeHidden();
  await pick(fahd, "حوت يطير");
  await pick(host, "مظلات");
  await pick(noura, "مظلات");
  await expect(noura.getByText("جوابك المخترع مشى على واحد، وأخذت ٣ نقاط!")).toBeVisible();
  await expect(host.getByText("جوابك المخترع مشى على واحد، وأخذت ٣ نقاط!")).toBeVisible();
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
    await write(page, `جواب ${name}`);
    if (rest.length > 0) await expect(page.getByText(`جواب ${name}`, { exact: true })).toBeHidden();
    await page.waitForTimeout(500);
    await writeAll(rest);
  };
  await writeAll(names);
  await page.getByRole("button", { name: "أنا سعد" }).click();
  await expect(answers(page).getByRole("button")).toHaveCount(4);
});

test("an answer that does not suit takes the question with it, for everyone", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const [noura = host, fahd = host] = players;
  await choose(host, "مشّها عليهم!");
  await press(host, "ابدأ الجولة");
  await expect(host.getByRole("textbox", { name: "جوابك المخترع" })).toBeVisible();
  const before = await host.getByRole("heading", { level: 2 }).first().innerText();
  await write(noura, "جواب نورة");
  await write(host, "جواب سعد");
  await write(fahd, "جواب فهد");
  await expect(answers(host).getByRole("button")).toHaveCount(4);
  await host.waitForTimeout(500);
  await pressAndConfirm(dock(host).getByRole("button", { name: "فيه جواب ما يناسب" }));
  await expect(noura.getByText("تبدّل السؤال للكل، لأن فيه جواب ما يناسب")).toBeVisible();
  await expect(noura.getByRole("textbox", { name: "جوابك المخترع" })).toBeVisible();
  await expect(noura.getByRole("heading", { level: 2 }).first()).not.toHaveText(before);
});

// why: «سلحفاة» keeps the pretend model quiet for longer than the game waits (tests/thinker/worker.ts).
test("while the answers are compared, every phone and the television say so", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, "مشّها عليهم!");
  await press(host, "ابدأ الجولة");
  await write(host, "سلحفاة");
  await write(players[0] ?? host, "جواب نورة");
  await write(players[1] ?? host, "جواب فهد");
  const note = "يتم دمج الإجابات بالذكاء الاصطناعي";
  await Promise.all([host, ...players, screen].map(page => expect(page.getByText(note)).toBeVisible()));
  await expect(dock(host).getByRole("button", { name: "اقفل الكتابة" })).toBeDisabled();
  await expect(answers(host).getByRole("button")).toHaveCount(4);
  await expect(host.getByText(note)).toBeHidden();
});

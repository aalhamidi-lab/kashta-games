import { expect, type Page } from "@playwright/test";

import { countryName } from "#content/countries.ts";

import { addGuests, addPeople, choose, newPhone, openGame, press } from "./game.ts";
import { roomAboveBar, sightOf } from "./measure.ts";
import { answerWith, askedOn, globeOn, pointAt } from "./on-globe.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "وين الدولة";
// why: Safari puts a name between two pixels, and then counts a hair of it as out of sight.
const WHOLE = { ratio: 0.99 };

const resultOn = (page: Page) => page.getByRole("main").getByRole("status");
const secondsLeft = async (page: Page) => {
  const shown = await page.getByRole("timer").innerText();
  return Number(shown.replaceAll(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))));
};
const nameOn = (page: Page, country: string) => page.getByRole("main").getByText(countryName(country), { exact: true });

test("ten for the country, three for the one next door, and the television shows both", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة"]);
  const [player = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, SEGMENT);
  await press(host, /ابدأ/);
  await expect(globeOn(player)).toBeVisible();
  const { country, near } = await askedOn(player);
  await answerWith(player, country);
  await expect(player.getByRole("button", { name: "وصل جوابك" })).toBeDisabled();
  await expect(nameOn(screen, country)).toHaveCount(0);
  await answerWith(host, near);

  await expect(resultOn(player)).toContainText("كفو عليك!");
  await expect(resultOn(player)).toContainText("+١٠");
  await expect(resultOn(host)).toContainText("قريب! هذي جارتها");
  await expect(resultOn(host)).toContainText("+٣");
  await expect(resultOn(screen)).toContainText("منيرة");
  await expect(nameOn(screen, country)).toBeInViewport(WHOLE);
  await expect(nameOn(screen, near)).toBeInViewport(WHOLE);
});

test("a press on the other side of the world shows on every phone", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "منيرة"]);
  const [player = host] = players;
  await choose(host, SEGMENT);
  await press(host, /ابدأ/);
  await expect(globeOn(player)).toBeVisible();
  const { country, near } = await askedOn(player);
  const far = ["BR", "AU"].find(one => one !== country && one !== near) ?? "";
  await answerWith(host, country);
  await answerWith(player, far);
  await expect(resultOn(host)).toContainText("كفو عليك!");
  await expect(nameOn(host, far)).toBeInViewport(WHOLE);
  await expect(nameOn(player, far)).toBeInViewport(WHOLE);
});

test("a finger that turns the globe presses nothing, and one that is late still counts", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد"]);
  await page.clock.install();
  await choose(page, SEGMENT);
  // why: whoever plays alone waits for nobody to pass the phone on, and gets a whole round.
  await press(page, "ابدأ ٥ أسئلة");
  await page.clock.fastForward(4000);
  const box = await globeOn(page).boundingBox();
  if (box === null) throw new Error("there is no globe to turn");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "لفّ الكرة واضغط الدولة" })).toBeDisabled();

  // why: whoever pressed a country and only forgot the button has answered.
  await page.mouse.click(x, y);
  await expect(page.getByRole("button", { name: "هذي هي" })).toBeEnabled();
  await page.clock.fastForward(1000 * (await secondsLeft(page)) - 3000);
  await expect(resultOn(page)).toContainText(/ما صابت|قريب|صح عليك/);
});

for (const [width, height] of [
  [320, 568],
  [568, 320],
] as const) {
  test(`the globe, the button and the answer have room on a screen of ${width} by ${height}`, async ({ browser }) => {
    const { host } = await openGame(browser, ["أبو عبدالرحمن بن عبدالعزيز"]);
    await host.setViewportSize({ width, height });
    await choose(host, SEGMENT);
    await press(host, /ابدأ/);
    await expect(globeOn(host)).toBeVisible();
    expect((await globeOn(host).boundingBox())?.height).toBeGreaterThan(125);
    const { country, near } = await askedOn(host);
    await pointAt(host, near);
    const send = host.getByRole("button", { name: "هذي هي" });
    expect(await roomAboveBar(host, send)).toBeGreaterThanOrEqual(0);
    await send.click();
    await expect(resultOn(host)).toContainText("قريب! هذي جارتها");
    await expect.poll(async () => roomAboveBar(host, resultOn(host).getByText("+٣"))).toBeGreaterThanOrEqual(0);
    await expect(nameOn(host, country)).toBeInViewport(WHOLE);
    if (width < height) await expect.poll(async () => sightOf(nameOn(host, country), resultOn(host))).toBe("in sight");
  });
}

for (const [width, height] of [
  [390, 664],
  [320, 568],
  [667, 331],
] as const) {
  test(`the answer and five people without a phone share a screen of ${width} by ${height}`, async ({ browser }) => {
    const { host, players } = await openGame(browser, ["سعد", "منيرة"]);
    const [player = host] = players;
    await host.setViewportSize({ width, height });
    await addGuests(host, ["جدتي", "خالتي نوف", "عبدالمحسن", "ريان", "أم خالد"]);
    await choose(host, SEGMENT);
    await press(host, /ابدأ/);
    await expect(globeOn(host)).toBeVisible();
    const { country, near } = await askedOn(host);
    await answerWith(host, country);
    await answerWith(player, near);

    const card = resultOn(host);
    await expect(card).toContainText("جاوب صح بدون جوال؟");
    const bar = host.getByRole("navigation");
    const over = width < height ? card : bar;
    // why: on its way up the card covers nothing yet, so the page has to come to rest first.
    await expect.poll(async () => sightOf(card.getByRole("button", { name: "جدتي" }), bar)).toBe("in sight");
    await expect.poll(async () => sightOf(globeOn(host), over)).toBe("in sight");
    await expect(globeOn(host)).toBeInViewport(WHOLE);
    await expect(nameOn(host, country)).toBeInViewport(WHOLE);
  });
}

test("one phone goes around, and each one looks for a country of their own", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, SEGMENT);
  await press(page, /ابدأ/);
  const turn = page.getByText(/^الدور على/);
  await expect(page.getByText("مرّروا الجوال")).toBeVisible();
  const [first, second] = (await turn.innerText()).includes("خالد") ? ["خالد", "منيرة"] : ["منيرة", "خالد"];
  await page.clock.fastForward(8000);
  await expect(page.getByRole("heading", { name: `الدور على ${first}` })).toBeVisible();
  const { country } = await askedOn(page);
  await answerWith(page, country);
  await expect(resultOn(page)).toContainText(`${first}: صح عليك!`);
  await expect(resultOn(page)).toContainText(`الدور الجاي: ${second}`);
  await press(page, "التالي");
  await expect(turn).toContainText(second);
});

import { mkdir, writeFile } from "node:fs/promises";

import type { Locator, Page } from "@playwright/test";

import { PLAYABLE, type Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";

import { bank, choose, dock, openGame, press } from "../../tests/phones/game.ts";
import { test } from "../../tests/phones/phone-test.ts";

const OUT = "src/web/looks";
const SIZE = { width: 390, height: 600 };
const NAMES = ["سعد", "نورة", "فهد", "أبو خالد"];
const TALKS: ReadonlySet<Segment> = new Set(["hello", "talk", "story", "wisdom", "kind"]);
// why: a picture that stays shows nothing of the Prophet, a verse or a hadith beside a cartoon face.
const SACRED = /ﷺ|النبي|سورة|الصحاب|رضي الله|السلام|متفق عليه|رواه|البخاري|مسلم|\{|الأمة|الخطاب|بن /;
// why: most of the stories are from the Quran and the Sunnah, and these are not.
const OWN_STORY = /موقف|سمعتها/;

type Table = { host: Page; players: Page[]; all: Page[] };
type Scene = (table: Table) => Promise<Page>;

const first = async (pages: Page[], find: (page: Page) => Locator): Promise<Page> => {
  const seen = await Promise.all(pages.map(async page => find(page).first().isVisible()));
  const page = pages[seen.indexOf(true)];
  if (page !== undefined) return page;
  await pages[0]?.waitForTimeout(200);
  return first(pages, find);
};

const watch =
  (ms: number): Scene =>
  async ({ players: [player], host }) => {
    await host.waitForTimeout(3400 + ms);
    return player ?? host;
  };

const suits = (shown: string, isStory: boolean) => !SACRED.test(shown) && (!isStory || OWN_STORY.test(shown));

const changeTopic = async (host: Page): Promise<void> => {
  const shown = await host.locator("main").innerText();
  if (suits(shown, shown.includes(SEGMENT_NAME.story))) return;
  await press(host, /^غيّر (?:الموضوع|البطاقة)/);
  await host.waitForTimeout(300);
  await changeTopic(host);
};

const talk: Scene = async ({ host, all }) => {
  await host.waitForTimeout(700);
  await changeTopic(host);
  await press(host, /^ابدأ/);
  await host.waitForTimeout(2500);
  return first(all.slice(1), page => page.getByText("اسمعوا لـ"));
};

const pressSome =
  (find: (page: Page) => Locator, who: number[]): Scene =>
  async ({ host, players, all }) => {
    await find(host).waitFor({ timeout: 9000 });
    await Promise.all(who.map(async at => find(all[at] ?? host).click()));
    await host.waitForTimeout(1500);
    return players[0] ?? host;
  };

const writeAll =
  (box: string, textsFor: (asked: string) => string[], group: string): Scene =>
  async ({ host, players, all }) => {
    const texts = textsFor(await host.locator("main").innerText());
    await Promise.all(
      all.map(async (page, at) => {
        await page.getByRole("textbox", { name: box }).fill(texts[at] ?? "");
        await page.getByRole("button", { name: "أرسل" }).click();
      })
    );
    await dock(host).getByRole("button", { name: "اعرضها للكل" }).waitFor();
    await host.waitForTimeout(600);
    await press(host, "اعرضها للكل");
    const [player = host] = players;
    await player.getByRole("group", { name: group }).waitFor();
    await player.waitForTimeout(900);
    return player;
  };

const lettersOf = (place: string) => Array.from(place.replaceAll(" ", ""));

const inOrder = async (page: Page, texts: string[]): Promise<void> => {
  const [text, ...rest] = texts;
  if (text === undefined) return;
  await page.locator("main").getByRole("button", { name: text, exact: true }).first().click();
  await page.waitForTimeout(150);
  await inOrder(page, rest);
};

const HOUSE = [
  [0.25, 0.9, 0.25, 0.45, 0.5, 0.15, 0.75, 0.45, 0.75, 0.9, 0.25, 0.9],
  [0.45, 0.9, 0.45, 0.62, 0.58, 0.62, 0.58, 0.9],
  [0.1, 0.9, 0.92, 0.9],
];

const drawLines = async (page: Page, [line, ...rest]: number[][]): Promise<void> => {
  const box = await page.getByRole("img", { name: "ارسم هنا" }).boundingBox();
  if (line === undefined || box === null) return;
  const at = (no: number): [number, number] => [
    box.x + box.width * (line[no] ?? 0),
    box.y + box.height * (line[no + 1] ?? 0),
  ];
  const on = async (no: number): Promise<void> => {
    if (no >= line.length) return;
    await page.mouse.move(...at(no), { steps: 5 });
    await on(no + 2);
  };
  await page.mouse.move(...at(0));
  await page.mouse.down();
  await on(2);
  await page.mouse.up();
  await drawLines(page, rest);
};

// what: a word for some of the dials, which whoever sees the picture would place where the needle stands.
const HINTS = new Map([
  ["صغير", "بسّة"],
  ["رخيص", "شاورما"],
  ["بطيء", "سيكل"],
  ["خفيف", "شنطة المدرسة"],
  ["ممل", "زحمة الصبح"],
  ["للصيف", "مكيّف"],
  ["للصبح", "قهوة"],
  ["ما له داعي", "ساعة يد"],
  ["ينتسى بسرعة", "أول يوم دوام"],
  ["يخوّف شوي", "قطو بالظلام"],
  ["مشوار قريب", "البقالة"],
  ["حظ", "لودو"],
  ["شخبطة", "رسمة ولدي"],
]);

const SCENES: Partial<Record<Segment, Scene>> = {
  same: pressSome(page => page.getByRole("button", { name: "أنا بعد!" }), [0, 1, 3]),
  poll: watch(1500),
  balloons: watch(7000),
  whack: async table => {
    const { host, players } = table;
    await watch(6500)(table);
    // why: whoever is wanted reads «نفسك!», and it says little to someone who has never played.
    return first(players, page => page.locator("main").filter({ hasText: "نقاطك", hasNotText: "نفسك" })).catch(
      () => host
    );
  },
  word: watch(14_000),
  prophet: watch(1500),
  land: async table => {
    const page = await watch(500)(table);
    const letters = await page.locator("main").getByRole("button").allInnerTexts();
    const sorted = (all: string[]) => all.toSorted().join("");
    const wanted = bank.towns.find(
      ({ place }) => sorted(lettersOf(place)) === sorted(letters.filter(text => text.length === 1))
    );
    await inOrder(page, lettersOf(wanted?.place ?? "").slice(0, 3));
    return page;
  },
  outsider: async ({ host, all }) => {
    await Promise.all(all.map(async page => page.getByRole("button", { name: "ورّني كلمتي" }).click()));
    const page = await first(all.slice(1), one => one.getByText(/السالفة عن|كلمتك|كلمتكم/));
    await host.waitForTimeout(500);
    return page;
  },
  taboo: async ({ host, all }) => {
    const speaker = await first(all, page => page.locator("main").getByRole("button", { name: "ابدأ" }));
    await speaker.locator("main").getByRole("button", { name: "ابدأ" }).click();
    await host.waitForTimeout(5000);
    return speaker;
  },
  bomb: async ({ host, all }) => {
    const holder = await first(all, page => page.getByText("تبدأ عندك!"));
    await press(host, "ولّعها");
    await host.waitForTimeout(4500);
    return holder;
  },
  bluff: writeAll("جوابك", asked => bank.bluffs.find(({ text }) => asked.includes(text))?.decoys ?? [], "الأجوبة"),
  funny: writeAll("تكملتك", () => ["بعير نايم", "كيس فحم فاضي", "نعال عمي", "فنجال قهوة بارد"], "الأجوبة"),
  tale: async ({ host, all }) => {
    const teller = await first(all, page => page.getByRole("group", { name: "وش بتكون السالفة؟" }));
    await teller.getByRole("group", { name: "وش بتكون السالفة؟" }).getByRole("button", { name: /هياط/ }).click();
    await teller.getByRole("button", { name: "خلصت" }).click();
    await host.waitForTimeout(900);
    return first(
      all.filter(page => page !== teller && page !== host),
      page => page.getByRole("group", { name: "وش حكمك؟" })
    );
  },
  sketch: async ({ host, all }) => {
    const artist = await first(all, page => page.locator("main").getByRole("button", { name: "ابدأ", exact: true }));
    await artist.locator("main").getByRole("button", { name: "ابدأ", exact: true }).click();
    await artist.getByRole("img", { name: "ارسم هنا" }).waitFor();
    await drawLines(artist, HOUSE);
    const others = all.filter(page => page !== artist);
    await Promise.all(
      ["عشّة", "كشك", "خيمة"].map(async (text, at) => {
        await others[at]?.getByRole("textbox", { name: "وش الرسمة؟" }).fill(text);
        await others[at]?.getByRole("button", { name: "أرسل" }).click();
      })
    );
    // why: "not that one" has to leave the top of the page first.
    await host.waitForTimeout(4500);
    return others.find(page => page !== host) ?? host;
  },
  dial: async ({ host, all }) => {
    const giver = await first(all, page => page.locator("main").getByRole("button", { name: "ابدأ", exact: true }));
    await giver.locator("main").getByRole("button", { name: "ابدأ", exact: true }).click();
    await giver.getByRole("textbox", { name: "كلمتك" }).waitFor();
    const shown = new Set((await giver.locator("main").innerText()).split("\n").map(line => line.trim()));
    const hint = [...HINTS].find(([from]) => shown.has(from))?.[1];
    if (hint === undefined) return host;
    await giver.getByRole("textbox", { name: "كلمتك" }).fill(hint);
    await giver.getByRole("button", { name: "أرسل" }).click();
    const page = all.find(one => one !== giver && one !== host) ?? host;
    await page.getByRole("slider", { name: "إبرتك" }).fill("34");
    await page.waitForTimeout(700);
    return page;
  },
  closing: watch(7000),
};

const start = async (host: Page, segment: Segment) => {
  if (segment === "closing") {
    await press(host, "الإدارة");
    const sheet = host.getByRole("dialog");
    await sheet.getByRole("listitem").filter({ hasText: "نورة" }).getByRole("button", { name: "+١٠" }).click();
    await sheet.getByRole("button", { name: "إغلاق" }).click();
  }
  await choose(host, SEGMENT_NAME[segment].replaceAll(/[؟!]/g, "."));
  if (segment !== "closing") await press(host, TALKS.has(segment) ? /اسحب/ : /ابدأ/);
};

// what: the picture as WebP, which the browser itself can write and nothing else here can.
const asWebp = async (page: Page, png: Buffer) => {
  const written = await page.evaluate(
    async source => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", 0.82);
    },
    `data:image/png;base64,${png.toString("base64")}`
  );
  return Buffer.from(written.slice(written.indexOf(",") + 1), "base64");
};

for (const segment of [...PLAYABLE, "closing"] as const) {
  test(segment, async ({ browser, context }) => {
    const draw = async (tries: number): Promise<void> => {
      const { host, players } = await openGame(browser, NAMES);
      await start(host, segment);
      const scene = SCENES[segment] ?? (TALKS.has(segment) ? talk : watch(1500));
      const page = await scene({ host, players, all: [host, ...players] });
      const shown = await page.locator("main").innerText();
      const isFine = segment === "verse" || segment === "prophet" || suits(shown, segment === "story");
      // why: the bar of the host would cover the end of the picture.
      if (!isFine || page === host) {
        if (tries === 0) throw new Error("nothing that came up suits a picture");
        await Promise.all(browser.contexts().map(async one => (one === context ? null : one.close())));
        return draw(tries - 1);
      }
      const png = await page.screenshot({ clip: { x: 0, y: 0, ...SIZE } });
      const blank = await context.newPage();
      await mkdir(OUT, { recursive: true });
      await writeFile(`${OUT}/${segment}.webp`, await asWebp(blank, png));
    };
    test.setTimeout(100_000);
    await draw(12);
  });
}

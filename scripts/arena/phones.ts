import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { chromium, type Page } from "@playwright/test";

const FRAME_MS = 250;
const PATIENCE_MS = 8000;
const WIDEST_PHONE = 900;

interface Look {
  path?: string;
  width?: number;
  height?: number;
  isCalm?: boolean;
}

// what: real pages in a real browser, each with cookies of its own, that stay open from one step to the next.
export const openPhones = async (address: string, album: string) => {
  mkdirSync(album, { recursive: true });
  const browser = await chromium.launch();
  const phones = new Map<string, Page>();
  const taken: string[] = [];

  const nextPicture = (label: string) => {
    const picture = join(album, `${String(taken.length + 1).padStart(3, "0")}-${label}.png`);
    taken.push(picture);
    return picture;
  };

  const phone = async (name: string, { path = "/", width = 390, height = 664, isCalm = false }: Look = {}) => {
    const known = phones.get(name);
    if (known !== undefined) return known;
    const isPhone = width < WIDEST_PHONE;
    const context = await browser.newContext({
      baseURL: address,
      locale: "ar-SA",
      viewport: { width, height },
      isMobile: isPhone,
      hasTouch: isPhone,
      deviceScaleFactor: isPhone ? 2 : 1,
      reducedMotion: isCalm ? "reduce" : "no-preference",
    });
    context.setDefaultTimeout(PATIENCE_MS);
    await context.addInitScript({ path: "tests/note-nasheed.js" });
    const page = await context.newPage();
    page.on("pageerror", error => console.error(`${name}: ${error.message}`));
    phones.set(name, page);
    await page.goto(path);
    return page;
  };

  const see = async (page: Page, label = "shot") => {
    const picture = nextPicture(label);
    await page.screenshot({ path: picture });
    return `${picture}\n${await page.locator("body").ariaSnapshot()}`;
  };

  // what: one picture with a frame for every quarter of a second, to see how something moves.
  const film = async (page: Page, seconds: number, label = "film") => {
    const frames: string[] = [];
    for (let left = Math.round((seconds * 1000) / FRAME_MS); left > 0; left -= 1) {
      // oxlint-disable-next-line eslint/no-await-in-loop
      const [frame] = await Promise.all([
        page.screenshot({ type: "jpeg", quality: 60, scale: "css" }),
        sleep(FRAME_MS),
      ]);
      frames.push(`<img src="data:image/jpeg;base64,${frame.toString("base64")}">`);
    }
    const { width = 390 } = page.viewportSize() ?? {};
    const sheet = await browser.newPage({ viewport: { width: 1500, height: 300 } });
    const columns = width < WIDEST_PHONE ? 6 : 3;
    await sheet.setContent(
      `<style>body{margin:0;display:grid;gap:6px;background:#777;grid-template-columns:repeat(${columns},1fr)}img{width:100%}</style>${frames.join("")}`
    );
    const picture = nextPicture(label);
    await sheet.screenshot({ path: picture, fullPage: true });
    await sheet.close();
    return picture;
  };

  return { phone, see, film, close: async () => browser.close() };
};

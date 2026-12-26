import { readFile } from "node:fs/promises";

import { chromium, type Browser } from "@playwright/test";

const OUT = "src/web/public";
const SUN = "#ffc414";
const INK = "#0e1b2c";
const CROWD = [0, 9, 13, 1, 6];

const art = async (name: string) => {
  const source = await readFile(`src/web/art/${name}.svg`, "utf8");
  return source.replace("<svg ", '<svg style="position:absolute;width:0;height:0" ');
};

const font = async (name: string) => (await readFile(`src/web/fonts/${name}.woff2`)).toString("base64");

// why: a launcher may cut a circle out of the middle four fifths, so there the shaker is smaller.
const iconOf = (
  room: number
) => `<svg viewBox="${100 - room / 2} ${140 - room / 2} ${room} ${room}" width="100%" height="100%">
  <use href="#shaker" width="200" height="250" />
  <use href="#face-happy" x="60" y="134" width="80" height="60" />
</svg>`;

// why: a chat shows either the whole picture or a square from its middle, so everything stands inside that square.
const CARD = `<style>
  body { display: grid; justify-items: center; align-content: center; gap: 10px }
  p { margin: 0; color: ${INK}; font: 800 33px/1.5 Baloo; direction: rtl }
  div { display: flex; gap: 2px }
</style>
<svg viewBox="-24 -24 402 270" width="536" height="360"><use href="#logo" x="-24" y="-24" width="402" height="270" /></svg>
<p>منافسة ووناسة في جمعاتكم وطلعاتكم</p>
<div>${CROWD.map(id => `<svg width="112" height="112"><use href="#character-${id}" /></svg>`).join("")}</div>`;

interface Picture {
  name: string;
  body: string;
  width: number;
  height: number;
  corner?: string;
}

// why: phones crop an installed icon to their own shape, and only the browser tab shows it as it is.
const PICTURES: Picture[] = [
  { name: "tab", body: iconOf(230), width: 96, height: 96, corner: "24%" },
  { name: "icon-180", body: iconOf(254), width: 180, height: 180 },
  { name: "icon-192", body: iconOf(254), width: 192, height: 192 },
  { name: "icon-512", body: iconOf(254), width: 512, height: 512 },
  { name: "icon-maskable", body: iconOf(318), width: 512, height: 512 },
  { name: "card", body: CARD, width: 1200, height: 630 },
];

const draw = async (browser: Browser, head: string, { name, body, width, height, corner = "0" }: Picture) => {
  const page = await browser.newPage({ viewport: { width, height } });
  const ground = `<style>body { margin: 0; height: 100vh; overflow: hidden; background: none }
    main { display: contents } html::before { content: ""; position: fixed; inset: 0; z-index: -1; border-radius: ${corner}; background: ${SUN} }</style>`;
  await page.setContent(`<!doctype html>${head}${ground}<body>${body}</body>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${name}.png`, omitBackground: true });
};

const browser = await chromium.launch();
const face = `<style>@font-face { font-family: Baloo; font-weight: 400 800; src: url(data:font/woff2;base64,${await font("baloo-arabic")}) }</style>`;
const head = `${face}${await art("characters")}${await art("brand")}`;
await Promise.all(PICTURES.map(picture => draw(browser, head, picture)));
await browser.close();

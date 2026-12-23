import { readFile } from "node:fs/promises";

import { chromium, type Browser } from "@playwright/test";

const OUT = "src/web/public";
const SUN = "#ffc414";
const INK = "#0e1b2c";
const CROWD = [4, 0, 9, 2, 13, 1, 6, 11, 3];

const art = async (name: string) => {
  const source = await readFile(`src/web/art/${name}.svg`, "utf8");
  return source.replace("<svg ", '<svg style="position:absolute;width:0;height:0" ');
};

const font = async (name: string) => (await readFile(`src/web/fonts/${name}.woff2`)).toString("base64");

const ICON = `<svg viewBox="0 0 200 200" width="100%" height="100%">
  <use href="#shaker" y="-14" width="200" height="250" />
  <use href="#face-happy" x="60" y="120" width="80" height="60" />
</svg>`;

const CARD = `<style>
  body { display: grid; justify-items: center; align-content: start; padding-top: 22px }
  p { margin: 4px 0 0; color: ${INK}; font: 800 41px Baloo; direction: rtl }
  div { position: absolute; bottom: -34px; display: flex; gap: 2px }
</style>
<svg viewBox="-24 -24 402 270" width="560" height="376"><use href="#logo" x="-24" y="-24" width="402" height="270" /></svg>
<p>منافسة ووناسة في جمعاتكم وطلعاتكم</p>
<div>${CROWD.map(id => `<svg width="130" height="130"><use href="#character-${id}" /></svg>`).join("")}</div>`;

interface Picture {
  name: string;
  body: string;
  width: number;
  height: number;
  corner?: string;
}

// why: phones crop an installed icon to their own shape, and only the browser tab shows it as it is.
const PICTURES: Picture[] = [
  { name: "tab", body: ICON, width: 96, height: 96, corner: "24%" },
  { name: "icon-180", body: ICON, width: 180, height: 180 },
  { name: "icon-192", body: ICON, width: 192, height: 192 },
  { name: "icon-512", body: ICON, width: 512, height: 512 },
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

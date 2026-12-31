import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

import { RELEASES, titleOf } from "#web/copy/releases.ts";

const WORKER = "sw.js";
const fileAt = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const hostName = (branch: string) => {
  const [, name = "1"] = /"name": "([^"]+)"/.exec(readFileSync(fileAt("wrangler.jsonc"), "utf8")) ?? [];
  return branch === "main" ? name : `${branch.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}-${name}`;
};

// why: a shared link shows its picture only from a full address, and Cloudflare gives each branch an address of its own.
const siteAddress = (): Plugin => ({
  name: "site-address",
  transformIndexHtml: html =>
    html.replaceAll("%SITE%", `https://${hostName(process.env.WORKERS_CI_BRANCH ?? "main")}.allamma.workers.dev`),
});

// why: these addresses open the same page, and as real files they need no server and no rule that answers for everything.
const PAGES = ["solo.html", "tv.html", "admin.html", "news.html"];

const copyPage = (): Plugin => ({
  name: "copy-page",
  enforce: "post",
  generateBundle(_options, bundle) {
    const page = bundle["index.html"];
    if (page?.type !== "asset") throw new Error("the page was not built");
    for (const fileName of PAGES) this.emitFile({ type: "asset", fileName, source: page.source });
  },
});

// what: what a page that was opened before a release asks for, to learn that there is a newer one.
const tellVersion = (): Plugin => ({
  name: "tell-version",
  generateBundle() {
    const [newest] = RELEASES;
    const news = newest?.news.map(item => ({ ...item, title: titleOf(item) }));
    this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ no: newest?.no, news }) });
  },
});

const SOON = `
    <main>
      <img src="/icon-512.png" alt="ملح اللمّة" width="168" height="168" />
      <h1>جاري نشر إصدار جديد<br />وبنعود لكم خلال دقائق</h1>
      <p>خلّ الصفحة مفتوحة، وبتفتح لك اللعبة لحالها.</p>
    </main>
  `;

const SOON_LOOK = `
  body { margin: 0; background: #ffc414; color: #0e1b2c; }
  main { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center;
    min-height: 100vh; padding: 24px; text-align: center; }
  img { border-radius: 36px; }
  h1 { margin: 24px 0 12px; font: 700 clamp(28px, 5vw, 64px) / 1.5 "Playpen Sans Arabic", sans-serif; }
  p { margin: 0; font: 800 clamp(17px, 2.4vw, 32px) / 1.6 "Baloo Bhaijaan 2", sans-serif; }
  @media (max-height: 480px) { img { width: 96px; height: 96px; border-radius: 22px; } h1 { margin: 12px 0 6px; } }
`;

// why: the page asks again by itself, so whoever waits on it lands in the new version at the address they opened.
const publishingSoon = (): Plugin => ({
  name: "publishing-soon",
  enforce: "post",
  generateBundle(_options, bundle) {
    this.emitFile({ type: "asset", fileName: "soon.css", source: SOON_LOOK });
    for (const file of ["index.html", ...PAGES]) {
      const page = bundle[file];
      if (page?.type !== "asset") throw new Error("the page was not built");
      page.source = String(page.source)
        .replace(/<script[^>]*><\/script>/, '<meta http-equiv="refresh" content="15" />')
        .replace("</head>", '  <link rel="stylesheet" href="/soon.css">\n  </head>')
        .replace(/<body>[^]*<\/body>/, `<body>${SOON}</body>`);
    }
  },
});

const listFiles = (): Plugin => ({
  name: "list-files",
  generateBundle(_options, bundle) {
    const worker = bundle[WORKER];
    if (worker?.type !== "chunk") return;
    // why: the nasheed and the pictures are heavier than all the rest together, and few phones ever need them.
    const files = Object.keys(bundle).filter(file => file.startsWith("assets/") && !/\.(?:mp3|webp)$/.test(file));
    worker.code = `const FILES = ${JSON.stringify(files.map(file => `/${file}`))};\n${worker.code}`;
  },
});

export default defineConfig({
  root: "src/web",
  plugins: [react(), siteAddress(), copyPage(), tellVersion(), listFiles(), publishingSoon()],
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
    // why: the game also opens in the browser of a television, and those from 2022 are this old.
    target: ["safari16", "chrome85"],
    cssTarget: ["safari16", "chrome109"],
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: { index: fileAt("src/web/index.html"), worker: fileAt("src/offline/worker.ts") },
      output: { entryFileNames: ({ name }) => (name === "worker" ? WORKER : "assets/[name]-[hash].js") },
    },
  },
  css: { modules: { localsConvention: "camelCaseOnly" } },
});

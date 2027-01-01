import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin, type Rolldown } from "vite";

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

const weightOf = (file: Rolldown.OutputAsset | Rolldown.OutputChunk | undefined) => {
  if (file === undefined) return 0;
  return Buffer.byteLength(file.type === "chunk" ? file.code : file.source);
};

const listFiles = (): Plugin => ({
  name: "list-files",
  generateBundle(_options, bundle) {
    const worker = bundle[WORKER];
    if (worker?.type !== "chunk") return;
    // why: the nasheed and the pictures are heavier than all the rest together, and few phones ever need them.
    const files = Object.keys(bundle).filter(file => file.startsWith("assets/") && !/\.(?:mp3|webp)$/.test(file));
    const list = files.map(file => [`/${file}`, weightOf(bundle[file])]);
    worker.code = `const FILES = ${JSON.stringify(list)};\n${worker.code}`;
  },
});

export default defineConfig({
  root: "src/web",
  plugins: [react(), siteAddress(), copyPage(), tellVersion(), listFiles()],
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

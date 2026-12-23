import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const WORKER = "sw.js";
const fileAt = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// why: a shared link shows its picture only from a full address, and the address starts with the name in wrangler.jsonc.
const siteAddress = (): Plugin => {
  const [, name = "1"] = /"name": "([^"]+)"/.exec(readFileSync(fileAt("wrangler.jsonc"), "utf8")) ?? [];
  return {
    name: "site-address",
    transformIndexHtml: html => html.replaceAll("%SITE%", `https://${name}.allamma.workers.dev`),
  };
};

const listFiles = (): Plugin => ({
  name: "list-files",
  generateBundle(_options, bundle) {
    const worker = bundle[WORKER];
    if (worker?.type !== "chunk") return;
    const files = Object.keys(bundle).filter(file => file.startsWith("assets/"));
    worker.code = `const FILES = ${JSON.stringify(files.map(file => `/${file}`))};\n${worker.code}`;
  },
});

export default defineConfig({
  root: "src/web",
  plugins: [react(), siteAddress(), listFiles()],
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
    target: ["safari16", "chrome109"],
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: { index: fileAt("src/web/index.html"), worker: fileAt("src/offline/worker.ts") },
      output: { entryFileNames: ({ name }) => (name === "worker" ? WORKER : "assets/[name]-[hash].js") },
    },
  },
  css: { modules: { localsConvention: "camelCaseOnly" } },
});

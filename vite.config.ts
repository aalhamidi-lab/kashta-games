import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "src/web",
  plugins: [react()],
  build: { outDir: "../../dist", emptyOutDir: true, target: ["safari16", "chrome109"], assetsInlineLimit: 0 },
  css: { modules: { localsConvention: "camelCaseOnly" } },
});

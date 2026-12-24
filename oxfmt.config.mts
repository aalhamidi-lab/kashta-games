import fmt from "@ashstack/fmt";
import { defineConfig } from "oxfmt";

export default defineConfig({
  ...fmt,
  ignorePatterns: ["dist/**", ".wrangler/**", "docs/**", "public/**", "package-lock.json", "src/web/globe/world.json"],
});

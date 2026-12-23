import type { TestProject } from "vitest/node";

import { runSite } from "../run-site.ts";
import { OLD_SITE_PORT, startOldSite } from "./old-site.ts";

const PORT = 9310;
export const OWNER_PIN = "test-pin-12";

declare module "vitest" {
  interface ProvidedContext {
    address: string;
  }
}

export default async function startServer(project: TestProject) {
  const stopOldSite = await startOldSite();
  const vars = { ADMIN_PIN: OWNER_PIN, OLD_SITE: `http://127.0.0.1:${OLD_SITE_PORT}` };
  const { address, stop } = await runSite(PORT, vars);
  project.provide("address", address);
  return async () => {
    stopOldSite();
    await stop();
  };
}

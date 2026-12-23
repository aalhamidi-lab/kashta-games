import type { TestProject } from "vitest/node";

import { runSite } from "../run-site.ts";
import { OLD_DATABASE } from "./old-site.ts";

const PORT = 9310;
export const OWNER_PIN = "test-pin-12";

declare module "vitest" {
  interface ProvidedContext {
    address: string;
  }
}

export default async function startServer(project: TestProject) {
  const { address, stop } = await runSite(PORT, OWNER_PIN, OLD_DATABASE);
  project.provide("address", address);
  return stop;
}

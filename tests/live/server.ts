import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import type { TestProject } from "vitest/node";

import { OLD_SITE_PORT, startOldSite } from "./old-site.ts";

const PORT = 9310;
const TRIES = 120;
export const OWNER_PIN = "test-pin-12";

declare module "vitest" {
  interface ProvidedContext {
    address: string;
  }
}

const isUp = async (address: string) => {
  try {
    return (await fetch(`${address}/api/bank`)).ok;
  } catch {
    return false;
  }
};

const waitFor = async (address: string, tries = TRIES): Promise<void> => {
  if (await isUp(address)) return;
  if (tries === 0) throw new Error("the server did not start");
  await sleep(250);
  await waitFor(address, tries - 1);
};

// what: runs the real server, with its real storage, sockets and alarms, for the tests in this folder.
export default async function startServer(project: TestProject) {
  const data = mkdtempSync(join(tmpdir(), "milh-live-"));
  const flags = ["--port", String(PORT), "--persist-to", data, "--show-interactive-dev-session=false"];
  const vars = ["--var", `ADMIN_PIN:${OWNER_PIN}`, "--var", `OLD_SITE:http://127.0.0.1:${OLD_SITE_PORT}`];
  const server = spawn("npx", ["wrangler", "dev", ...flags, ...vars], {
    env: { ...process.env, CI: "1", CLOUDFLARE_CF_FETCH_ENABLED: "false", WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  const log: string[] = [];
  server.stdout.on("data", chunk => log.push(String(chunk)));
  server.stderr.on("data", chunk => log.push(String(chunk)));

  const address = `http://127.0.0.1:${PORT}`;
  const stopOldSite = await startOldSite();
  // why: the server writes its last files while it closes, so its folder goes only after it has.
  const stop = async () => {
    stopOldSite();
    const isClosed = once(server, "exit");
    if (server.pid !== undefined) process.kill(-server.pid, "SIGTERM");
    await isClosed;
    rmSync(data, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  };
  try {
    await waitFor(address);
  } catch (error) {
    await stop();
    throw new Error(log.join(""), { cause: error });
  }
  project.provide("address", address);
  return stop;
}

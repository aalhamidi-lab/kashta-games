import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const TRIES = 120;

const isUp = async (address: string) => {
  try {
    return (await fetch(`${address}/api/bank`)).ok;
  } catch {
    return false;
  }
};

const waitFor = async (address: string, tries = TRIES): Promise<void> => {
  if (await isUp(address)) return;
  if (tries === 0) throw new Error("the site did not start");
  await sleep(250);
  await waitFor(address, tries - 1);
};

// what: builds and runs the real site with its real storage, sockets and alarms, on data that is thrown away.
export const runSite = async (port: number, vars: Record<string, string>) => {
  const data = mkdtempSync(join(tmpdir(), "milh-"));
  const flags = ["--port", String(port), "--persist-to", data, "--show-interactive-dev-session=false"];
  const given = Object.entries(vars).flatMap(([name, value]) => ["--var", `${name}:${value}`]);
  const site = spawn("npx", ["wrangler", "dev", ...flags, ...given], {
    env: { ...process.env, CI: "1", CLOUDFLARE_CF_FETCH_ENABLED: "false", WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  const log: string[] = [];
  site.stdout.on("data", chunk => log.push(String(chunk)));
  site.stderr.on("data", chunk => log.push(String(chunk)));

  // why: the site writes its last files while it closes, so its folder goes only after it has.
  const stop = async () => {
    const isClosed = once(site, "exit");
    if (site.pid !== undefined) process.kill(-site.pid, "SIGTERM");
    await isClosed;
    rmSync(data, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  };
  const address = `http://127.0.0.1:${port}`;
  try {
    await waitFor(address);
  } catch (error) {
    await stop();
    throw new Error(log.join(""), { cause: error });
  }
  return { address, stop };
};

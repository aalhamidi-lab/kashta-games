import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";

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

const env = { ...process.env, CI: "1", CLOUDFLARE_CF_FETCH_ENABLED: "false", WRANGLER_SEND_METRICS: "false" };

const fillOldDatabase = async (data: string, statements: string) => {
  const place = ["--local", "--persist-to", data];
  await promisify(execFile)("npx", ["wrangler", "d1", "execute", "allamma", ...place, "--command", statements], {
    env,
  });
};

// what: builds and runs the real site with its real storage, sockets and alarms, on data that is thrown away.
export const runSite = async (port: number, pin: string, oldDatabase = "") => {
  const address = `http://127.0.0.1:${port}`;
  // why: a run that was cut short leaves its site behind, and the tests would quietly try that one instead.
  if (await isUp(address)) throw new Error(`another copy of the site already answers at ${address}, stop it first`);
  const data = mkdtempSync(join(tmpdir(), "milh-"));
  if (oldDatabase !== "") await fillOldDatabase(data, oldDatabase);
  const flags = ["--port", String(port), "--persist-to", data, "--show-interactive-dev-session=false"];
  const site = spawn("npx", ["wrangler", "dev", ...flags, "--var", `ADMIN_PIN:${pin}`], {
    env,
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
  try {
    await waitFor(address);
  } catch (error) {
    await stop();
    throw new Error(log.join(""), { cause: error });
  }
  return { address, stop };
};

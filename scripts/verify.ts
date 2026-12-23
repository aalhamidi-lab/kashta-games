import { spawn } from "node:child_process";
import { globSync } from "node:fs";
import { dirname } from "node:path";

type Check = readonly [name: string, ...command: string[]];

const run = ([name, ...args]: Check) =>
  new Promise<boolean>(done => {
    const startedAt = Date.now();
    const output: string[] = [];
    const check = spawn("npx", args, { stdio: ["ignore", "pipe", "pipe"] });
    check.stdout.on("data", chunk => output.push(String(chunk)));
    check.stderr.on("data", chunk => output.push(String(chunk)));
    check.on("close", code => {
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
      console.log(`${code === 0 ? "ok    " : "FAILED"} ${name} (${seconds} s)`);
      if (code !== 0) console.log(output.join(""));
      done(code === 0);
    });
  });

const projects = globSync(["tsconfig.json", "src/**/tsconfig.json", "tests/**/tsconfig.json"]).map(dirname);

const QUICK: Check[] = [
  ["format", "oxfmt", "--check", "."],
  ["lint", "oxlint", "--type-aware", "."],
  ["rules of the game", "vitest", "run", "--project", "rules"],
  ...projects.map((project): Check => [`types in ${project}`, "tsc", "-p", project]),
];

// why: both build the page into the same folder, so they take turns.
const SLOW: Check[] = [
  ["real server", "vitest", "run", "--project", "live"],
  ["phones", "playwright", "test", "--project", "android", "--trace", "off"],
];

const passed = await Promise.all(QUICK.map(run));
for (const check of SLOW) {
  // oxlint-disable-next-line eslint/no-await-in-loop
  passed.push(await run(check));
}
const isSound = passed.every(Boolean);
console.log(isSound ? "\nEverything holds." : "\nSomething is broken. Fix it before publishing.");
process.exitCode = isSound ? 0 : 1;

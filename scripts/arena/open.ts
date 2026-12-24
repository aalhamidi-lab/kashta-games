import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { text } from "node:stream/consumers";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

import * as v from "valibot";

import { runSite } from "../../tests/run-site.ts";
import { bringCrowd } from "./crowd.ts";
import { openPhones } from "./phones.ts";
import { ARENA_SOCKET, OWNER_PIN, SITE_PORT } from "./places.ts";

const [, , album = join(tmpdir(), "milh-arena")] = process.argv;

const { address, stop } = await runSite(SITE_PORT, OWNER_PIN);
const { phone, see, film, close } = await openPhones(address, resolve(album));

const tools = {
  phone,
  see,
  film,
  sleep,
  address,
  ownerPin: OWNER_PIN,
  crowd: async (code: string, names: string[]) => bringCrowd(address, code, names),
  // what: a place for anything that the next step needs.
  memory: {},
};

const StepSchema = v.object({ default: v.function() });

const steps = mkdtempSync(join(tmpdir(), "milh-steps-"));
const taken: string[] = [];

// what: a step is the body of a function. It gets the tools above, and what it returns is printed.
const take = async (code: string): Promise<unknown> => {
  const file = join(steps, `${taken.length}.mjs`);
  taken.push(file);
  writeFileSync(file, `export default async ({ ${Object.keys(tools).join(", ")} }) => {\n${code}\n};\n`);
  const { default: step } = v.parse(StepSchema, await import(pathToFileURL(file).href));
  return step(tools);
};

const arena = createServer((request, response) => {
  text(request)
    .then(take)
    .then(
      result => response.end(typeof result === "string" ? result : JSON.stringify(result ?? "done", null, 2)),
      (error: unknown) => {
        response.statusCode = 500;
        response.end(error instanceof Error ? error.stack : String(error));
      }
    );
});
rmSync(ARENA_SOCKET, { force: true });
arena.listen(ARENA_SOCKET, () => console.log(`The arena is open. Pictures go to ${resolve(album)}`));

const leave = async () => {
  arena.close();
  await close();
  await stop();
  process.exit(0);
};
process.on("SIGTERM", () => void leave());
process.on("SIGINT", () => void leave());

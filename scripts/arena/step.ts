import { text } from "node:stream/consumers";

import { ARENA_PORT } from "./ports.ts";

const answer = await fetch(`http://127.0.0.1:${ARENA_PORT}`, { method: "POST", body: await text(process.stdin) });
console.log(await answer.text());
process.exitCode = answer.ok ? 0 : 1;

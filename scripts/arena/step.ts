import { request } from "node:http";

import { ARENA_SOCKET } from "./places.ts";

const step = request({ socketPath: ARENA_SOCKET, method: "POST" }, answer => {
  answer.pipe(process.stdout);
  process.exitCode = answer.statusCode === 200 ? 0 : 1;
});
step.on("error", () => {
  console.error("The arena is closed. Open it with: node scripts/arena/open.ts");
  process.exitCode = 1;
});
process.stdin.pipe(step);

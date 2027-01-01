import { CLOSE } from "#protocol/messages.ts";
import type { Problem } from "#web/table/table.ts";

// what: what the page says for each reason that the server gives when it ends a line.
export const PROBLEM_FOR = new Map<number, Problem>([
  [CLOSE.noRoom, "noRoom"],
  [CLOSE.crowded, "crowded"],
  [CLOSE.locked, "locked"],
  [CLOSE.wrongKey, "wrongKey"],
  [CLOSE.sentOut, "sentOut"],
  [CLOSE.tooMany, "tooMany"],
  [CLOSE.lastRoom, "lastRoom"],
  [CLOSE.lastKey, "lastKey"],
]);

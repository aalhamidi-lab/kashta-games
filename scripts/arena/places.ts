import { tmpdir } from "node:os";
import { join } from "node:path";

export const SITE_PORT = 9330;
export const OWNER_PIN = "arena-pin-9";

// why: the arena runs whatever it is sent, and a web page can reach a port of this machine but never a socket file.
export const ARENA_SOCKET = join(tmpdir(), "milh-arena.sock");

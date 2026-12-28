import type { Env } from "#server/env.ts";

const SAVED_AS = "leads-to";

export type Standing = "gone" | "theirs" | "yours";

// what: a code that a host chose. The room of that name keeps no game, only the first code of the game it leads to.
export class BorrowedCode {
  private readonly storage: DurableObjectStorage;
  private readonly env: Env;

  constructor(storage: DurableObjectStorage, env: Env) {
    this.storage = storage;
    this.env = env;
  }

  leadsTo() {
    return this.storage.kv.get<string>(SAVED_AS) ?? null;
  }

  lead(code: string) {
    this.storage.kv.put(SAVED_AS, code);
  }

  async standing(device: string): Promise<Standing> {
    const code = this.leadsTo();
    return code === null ? "gone" : this.env.ROOM.getByName(code).standing(device);
  }

  async closeGame() {
    const code = this.leadsTo();
    if (code !== null) await this.env.ROOM.getByName(code).closeGame();
  }
}

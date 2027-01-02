import { tally } from "#game/index.ts";
import { siteOf, type Env } from "#server/env.ts";
import type { RoomRecord } from "#server/room-record.ts";

// what: everything a room tells the rest of the site, without ever making its own phones wait for it.
export class Reports {
  private readonly ctx: DurableObjectState;
  private readonly env: Env;
  private counted: string | null;
  private phones = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
    this.counted = ctx.storage.kv.get<string | null>("counted") ?? null;
  }

  inBackground(work: Promise<unknown>) {
    this.ctx.waitUntil(work.catch((error: unknown) => console.error("a room failed at something on the side", error)));
  }

  countPlayer() {
    this.inBackground(siteOf(this.env).count("players"));
  }

  countPlay(before: RoomRecord, after: RoomRecord) {
    const { counted, segment } = tally(this.counted, before.game, after.game);
    if (segment !== null) this.inBackground(siteOf(this.env).count(`play:${segment}`));
    if (counted === this.counted) return;
    this.counted = counted;
    this.ctx.storage.kv.put("counted", counted);
  }

  tellPhones(code: string, count: number) {
    if (count === this.phones) return;
    this.phones = count;
    this.inBackground(siteOf(this.env).reportRoom(code, count));
  }
}

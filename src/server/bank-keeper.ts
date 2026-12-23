import { bundledBank } from "#content/bundled.ts";
import { withEdits } from "#content/edits.ts";
import type { Bank } from "#content/schema.ts";
import { siteOf, type Env } from "#server/env.ts";
import type { OwnerContent } from "#server/site.ts";

const FRESH_MS = 60_000;

const mergedBank = (content: OwnerContent | null): Bank =>
  content === null ? bundledBank : { ...withEdits(bundledBank, content.edits), images: content.images };

export class BankKeeper {
  bank: Bank;
  private readonly storage: DurableObjectStorage;
  private readonly env: Env;
  private content: OwnerContent | null;
  private checkedAt = 0;

  constructor(storage: DurableObjectStorage, env: Env) {
    this.storage = storage;
    this.env = env;
    this.content = storage.kv.get<OwnerContent>("content") ?? null;
    this.bank = mergedBank(this.content);
  }

  // why: a game must go on when the owner's edits cannot be read, so it keeps the last copy it had.
  async refresh() {
    const now = Date.now();
    if (now - this.checkedAt < FRESH_MS) return;
    this.checkedAt = now;
    try {
      const fresh = await siteOf(this.env).contentAfter(this.content?.version ?? null);
      if (fresh === null) return;
      this.bank = mergedBank(fresh);
      this.content = fresh;
      this.storage.kv.put("content", fresh);
    } catch (error) {
      console.error("the owner's content is out of reach", error);
    }
  }
}

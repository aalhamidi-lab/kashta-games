import * as v from "valibot";

import { bundledBank } from "#content/bundled.ts";
import type { Bank } from "#content/schema.ts";
import { siteOf, type Env } from "#server/env.ts";
import { ownerBank, OwnerContentSchema } from "#server/owner-content.ts";

// why: many phones come in at the same moment, and one look at the owner's changes serves them all.
const FRESH_MS = 2000;

export class BankKeeper {
  bank: Bank = bundledBank;
  private readonly storage: DurableObjectStorage;
  private readonly env: Env;
  private version: number | null = null;
  private checkedAt = 0;

  constructor(storage: DurableObjectStorage, env: Env) {
    this.storage = storage;
    this.env = env;
    const saved = v.safeParse(OwnerContentSchema, storage.kv.get("content"));
    if (!saved.success) return;
    this.version = saved.output.version;
    this.bank = ownerBank(saved.output);
  }

  // why: a game must go on when the owner's edits cannot be read, so it keeps the last copy it had.
  async refresh(hasChanged = false) {
    const now = Date.now();
    if (!hasChanged && now - this.checkedAt < FRESH_MS) return;
    this.checkedAt = now;
    try {
      const fresh = await siteOf(this.env).contentAfter(this.version);
      if (fresh === null) return;
      this.bank = ownerBank(fresh);
      this.version = fresh.version;
      this.storage.kv.put("content", fresh);
    } catch (error) {
      console.error("the owner's content is out of reach", error);
    }
  }
}

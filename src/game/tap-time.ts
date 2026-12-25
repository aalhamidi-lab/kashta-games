import { SETTLE_MS } from "#game/rules.ts";

// why: a phone reports when it was tapped, but it can only move that time back as far as a slow connection would.
export const tapTime = (at: number, now: number) => Math.min(now, Math.max(at, now - SETTLE_MS));

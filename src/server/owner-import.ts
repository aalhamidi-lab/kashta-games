import * as v from "valibot";

import { bundledBank } from "#content/bundled.ts";
import { fromOldSite, type OldSite } from "#content/old-site.ts";
import type { Imported } from "#protocol/owner.ts";
import { siteOf, type Env } from "#server/env.ts";
import { fail, readJson, reply } from "#server/http.ts";
import { plainPin } from "#server/owner-session.ts";

// why: SQLite storage takes at most 2 MB in one row.
export const MAX_IMAGE_BYTES = 1_500_000;
// why: one request to a free Worker may make only 50 calls outside, and each picture is one of them.
const MOST_IMAGES_AT_ONCE = 40;

const ImportSchema = v.object({ pin: v.optional(v.pipe(v.string(), v.maxLength(100)), "") });
const OldAnswerSchema = v.object({ content: v.unknown() });

const importedId = (id: string) => `i-old-${id}`;

const importImage = async (address: string, id: string, env: Env) => {
  const response = await fetch(`${address}/api/img/${encodeURIComponent(id)}`);
  if (!response.ok) return false;
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength > MAX_IMAGE_BYTES) return false;
  await siteOf(env).saveImage(importedId(id), response.headers.get("content-type") ?? "image/jpeg", bytes);
  return true;
};

const importImages = async (address: string, ids: string[], env: Env) => {
  const have = new Set((await siteOf(env).content()).images);
  const missing = ids.filter(id => !have.has(importedId(id)));
  const taken = await Promise.all(missing.slice(0, MOST_IMAGES_AT_ONCE).map(id => importImage(address, id, env)));
  const images = taken.filter(Boolean).length;
  return { images, imagesLeft: missing.length - images };
};

const keep = async ({ edits, removed, settings }: OldSite, env: Env) => {
  const site = siteOf(env);
  const gone = Object.entries(removed).filter(([, ids]) => ids.length > 0);
  if (edits.length > 0) await site.saveItems(edits);
  await Promise.all(gone.map(([deck, ids]) => site.removeItems(deck, ids)));
  await site.saveSettings(settings);
};

// what: brings over whatever the owner added, changed or removed in the old site, pictures included.
export const importOldSite = async (request: Request, env: Env) => {
  const { ADMIN_PIN = "", OLD_SITE = "" } = env;
  if (OLD_SITE === "") return fail("noOldSite");
  const parsed = v.safeParse(ImportSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");

  const pin = plainPin(parsed.output.pin) === "" ? ADMIN_PIN : parsed.output.pin;
  try {
    const response = await fetch(`${OLD_SITE}/api/host`, { headers: { "x-pin": encodeURIComponent(plainPin(pin)) } });
    if (response.status === 401) return fail("wrongPin");
    if (response.status === 429) return fail("tooMany");
    if (!response.ok) return fail("oldSiteSilent");

    const old = fromOldSite(v.parse(OldAnswerSchema, await response.json()).content, bundledBank);
    await keep(old, env);
    const pictures = await importImages(OLD_SITE, old.images, env);
    const imported: Imported = { items: old.edits.length, skipped: old.skipped, ...pictures };
    return reply(imported);
  } catch (error) {
    console.error("the old site could not be read", error);
    return fail("oldSiteSilent");
  }
};

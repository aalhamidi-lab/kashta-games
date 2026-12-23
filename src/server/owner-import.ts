import * as v from "valibot";

import { bundledBank } from "#content/bundled.ts";
import { fromOldSite, type OldSite } from "#content/old-site.ts";
import type { Imported } from "#protocol/owner.ts";
import { siteOf, type Env } from "#server/env.ts";
import { fail, readJson, reply } from "#server/http.ts";
import { OldSiteError, oldSiteFor, type OldSiteSource } from "#server/old-site.ts";

// why: SQLite storage takes at most 2 MB in one row.
export const MAX_IMAGE_BYTES = 1_500_000;

const ImportSchema = v.object({ pin: v.optional(v.pipe(v.string(), v.maxLength(100)), "") });

const NOTHING: Imported = { items: 0, skipped: [], images: 0, imagesLeft: 0 };

const importedId = (id: string) => `i-old-${id}`;

const importImage = async (source: OldSiteSource, id: string, env: Env) => {
  const picture = await source.image(id);
  if (picture === null || picture.bytes.byteLength > MAX_IMAGE_BYTES) return false;
  await siteOf(env).saveImage(importedId(id), picture.type, picture.bytes);
  return true;
};

const importImages = async (source: OldSiteSource, ids: string[], env: Env) => {
  const have = new Set((await siteOf(env).content()).images);
  const missing = ids.filter(id => !have.has(importedId(id)));
  const taken = await Promise.all(missing.slice(0, source.imagesAtOnce).map(id => importImage(source, id, env)));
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

const bringOver = async (source: OldSiteSource, env: Env): Promise<Imported> => {
  const content = await source.content();
  if (content === null) return NOTHING;
  const old = fromOldSite(content, bundledBank);
  await keep(old, env);
  return { items: old.edits.length, skipped: old.skipped, ...(await importImages(source, old.images, env)) };
};

// what: brings over whatever the owner added, changed or removed in the old site, pictures included.
export const importOldSite = async (request: Request, env: Env) => {
  const parsed = v.safeParse(ImportSchema, await readJson(request));
  if (!parsed.success) return fail("badRequest");
  const source = oldSiteFor(env, parsed.output.pin);
  if (source === null) return fail("noOldSite");
  try {
    return reply(await bringOver(source, env));
  } catch (error) {
    if (error instanceof OldSiteError) return fail(error.failure);
    console.error("the old site could not be read", error);
    return fail("oldSiteSilent");
  }
};
